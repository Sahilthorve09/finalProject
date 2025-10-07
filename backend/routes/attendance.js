const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const { Attendance, Enrollment, Course, Subject, User, AttendanceSession } = require('../models');
const { Op, fn, col } = require('sequelize');
const crypto = require('crypto');

// Get attendance records with filtering
// Haversine distance in meters
function distanceMeters(lat1, lon1, lat2, lon2) {
  function toRad(x) { return x * Math.PI / 180; }
  const R = 6371000; // meters
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat/2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon/2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// Start QR attendance session (faculty)
router.post('/sessions/start', authenticate, authorize('faculty'), async (req, res) => {
  try {
    const { subjectId, year, semester, durationMinutes = 10, lat, lng, radiusMeters = 100 } = req.body;
    const user = req.user;

    // Get subject details
    const subject = await Subject.findByPk(subjectId);
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Subject not found.' });
    }

    // Find the course for this faculty, subject, year combination
    const course = await Course.findOne({
      where: {
        facultyId: user.id,
        subjectId: subjectId,
        year: year,
        semester: semester
      }
    });
    
    const ensuredCourse = course;
    if (!ensuredCourse) {
      return res.status(403).json({ success: false, message: 'You are not assigned to teach this subject for this year/semester.' });
    }

    const code = crypto.randomBytes(6).toString('hex');
    const now = new Date();
    const expiresAt = new Date(now.getTime() + Number(durationMinutes) * 60000);

    const session = await AttendanceSession.create({
      courseId: ensuredCourse.id,
      facultyId: user.id,
      code,
      status: 'open',
      startsAt: now,
      expiresAt,
      lat: lat ?? null,
      lng: lng ?? null,
      radiusMeters: radiusMeters ?? 100,
    });

    res.json({
      success: true,
      data: {
        sessionId: session.id,
        code: session.code,
        expiresAt: session.expiresAt,
        subject: {
          id: subject.id,
          name: subject.name,
          code: subject.code
        },
        year,
        semester,
        faculty: {
          name: `${user.firstName} ${user.lastName}`,
          email: user.email
        },
        qrPayload: { s: session.id, c: session.code },
      }
    });
  } catch (error) {
    console.error('Start session error:', error);
    res.status(500).json({ success: false, message: 'Failed to start session', error: error.message });
  }
});

// Start a test QR attendance session (faculty) - disabled in production
router.post('/sessions/start-test', authenticate, authorize('faculty'), async (req, res) => {
  try {
    return res.status(403).json({ success: false, message: 'Test session endpoint is disabled.' });

    function currentAcademicYear() {
      const now = new Date();
      const y = now.getFullYear();
      const m = now.getMonth() + 1;
      return m >= 7 ? `${y}-${String((y + 1) % 100).padStart(2, '0')}` : `${y - 1}-${String(y % 100).padStart(2, '0')}`;
    }

    // Ensure a dummy subject exists in the faculty's department
    const fallbackDeptId = user.departmentId || null;
    const fallbackUniId = user.universityId || null;
    const code = `TEST-QR-${user.id}`;
    let subject = await Subject.findOne({ where: { code } });
    if (!subject) {
      subject = await Subject.create({
        name: 'Test Attendance Subject',
        code,
        universityId: fallbackUniId,
        departmentId: fallbackDeptId,
        department: user.department || 'General',
        year: 1,
        credits: 1,
        isActive: true,
      });
    }

    // Ensure a course exists linking faculty and subject
    let course = await Course.findOne({
      where: {
        facultyId: user.id,
        subjectId: subject.id,
        year: 1,
        semester: 1,
        academicYear: currentAcademicYear(),
      }
    });
    if (!course) {
      course = await Course.create({
        subjectId: subject.id,
        facultyId: user.id,
        universityId: fallbackUniId,
        departmentId: fallbackDeptId,
        year: 1,
        semester: 1,
        academicYear: currentAcademicYear(),
        maxStudents: 60,
        currentEnrollment: 0,
        status: 'active',
        isActive: true,
        description: 'Auto-created test course for QR session'
      });
    }

    const sessionCode = crypto.randomBytes(6).toString('hex');
    const now = new Date();
    const expiresAt = new Date(now.getTime() + Number(durationMinutes) * 60000);

    const session = await AttendanceSession.create({
      courseId: course.id,
      facultyId: user.id,
      code: sessionCode,
      status: 'open',
      startsAt: now,
      expiresAt,
      lat: lat ?? null,
      lng: lng ?? null,
      radiusMeters: radiusMeters ?? 100,
    });

    res.json({
      success: true,
      data: {
        sessionId: session.id,
        code: session.code,
        expiresAt: session.expiresAt,
        subject: { id: subject.id, name: subject.name, code: subject.code },
        year: 1,
        semester: 1,
        faculty: { name: `${user.firstName} ${user.lastName}`, email: user.email },
        qrPayload: { s: session.id, c: session.code },
      }
    });
  } catch (error) {
    console.error('Start test session error:', error);
    res.status(500).json({ success: false, message: 'Failed to start test session', error: error.message });
  }
});

// Student scans QR to mark attendance
router.post('/sessions/scan', authenticate, authorize('student'), async (req, res) => {
  try {
    const { sessionId, code, lat, lng } = req.body || {};
    const user = req.user; // student

    // Strict validation: both sessionId and code are required
    if (!sessionId || !code) {
      return res.status(400).json({ success: false, message: 'sessionId and code are required' });
    }

    const session = await AttendanceSession.findOne({ where: { id: sessionId, code } });

    if (!session) return res.status(400).json({ success: false, message: 'Invalid session' });
    if (session.status !== 'open') return res.status(400).json({ success: false, message: 'Session closed' });
    if (new Date() > new Date(session.expiresAt)) return res.status(400).json({ success: false, message: 'Session expired' });

    // Geofence check if provided
    if (session.lat != null && session.lng != null && lat != null && lng != null && session.radiusMeters) {
      const d = distanceMeters(Number(lat), Number(lng), Number(session.lat), Number(session.lng));
      if (d > Number(session.radiusMeters)) {
        return res.status(400).json({ success: false, message: 'You are outside the attendance area' });
      }
    }

    // Ensure student enrolled in course
    const enrollment = await Enrollment.findOne({ where: { studentId: user.id, courseId: session.courseId, status: 'enrolled' } });
    if (!enrollment) return res.status(403).json({ success: false, message: 'Not enrolled in this course' });

    const today = new Date();
    const dateOnly = today.toISOString().slice(0,10);

    // Upsert attendance as present
    const [record, created] = await Attendance.findOrCreate({
      where: { enrollmentId: enrollment.id, date: dateOnly },
      defaults: {
        courseId: session.courseId,
        studentId: user.id,
        date: dateOnly,
        status: 'present',
        timeIn: today.toTimeString().slice(0,8),
        markedBy: session.facultyId,
        markedAt: new Date()
      }
    });

    if (!created) {
      // If already exists, update to present
      await record.update({ status: 'present', timeIn: today.toTimeString().slice(0,8), markedBy: session.facultyId, markedAt: new Date() });
    }

    res.json({ success: true, message: 'Attendance marked present' });
  } catch (error) {
    console.error('Scan session error:', error);
    res.status(500).json({ success: false, message: 'Failed to mark attendance', error: error.message });
  }
});

// Close session and mark absentees
router.post('/sessions/close', authenticate, authorize('faculty'), async (req, res) => {
  try {
    const { sessionId } = req.body;
    const user = req.user;

    const session = await AttendanceSession.findByPk(sessionId);
    if (!session) return res.status(404).json({ success: false, message: 'Session not found' });
    if (session.facultyId !== user.id) return res.status(403).json({ success: false, message: 'Not your session' });

    await session.update({ status: 'closed' });

    const today = new Date();
    const dateOnly = today.toISOString().slice(0,10);

    // Get all enrolled students
    const enrollments = await Enrollment.findAll({ where: { courseId: session.courseId, status: 'enrolled' } });
    const enrollmentIds = enrollments.map(e => e.id);

    // Find which enrollments already have a record today
    const existing = await Attendance.findAll({ where: { enrollmentId: { [Op.in]: enrollmentIds }, date: dateOnly } });
    const presentSet = new Set(existing.map(r => r.enrollmentId));

    const absents = enrollments.filter(e => !presentSet.has(e.id));
    const bulk = absents.map(e => ({
      enrollmentId: e.id,
      courseId: session.courseId,
      studentId: e.studentId,
      date: dateOnly,
      status: 'absent',
      markedBy: user.id,
      markedAt: new Date()
    }));

    if (bulk.length > 0) await Attendance.bulkCreate(bulk);

    res.json({ success: true, message: 'Session closed. Absentees marked.', absenteesCount: bulk.length });
  } catch (error) {
    console.error('Close session error:', error);
    res.status(500).json({ success: false, message: 'Failed to close session', error: error.message });
  }
});

router.get('/', authenticate, async (req, res) => {
  try {
    const {
      courseId,
      studentId,
      enrollmentId,
      date,
      startDate,
      endDate,
      status,
      subjectId,
      year,
      semester,
      page = 1,
      limit = 20
    } = req.query;

    const user = req.user;
    const offset = (page - 1) * limit;

    // Build where clause based on user role
    let whereClause = {};

    // Role-based access control
    if (user.userType === 'student') {
      whereClause.studentId = user.id;
    } else if (user.userType === 'faculty') {
      // Faculty can see attendance for courses they teach
      whereClause = {
        ...whereClause,
        '$course.facultyId$': user.id
      };
    }

    // Apply additional filters
    if (courseId) whereClause.courseId = courseId;
    if (studentId) whereClause.studentId = studentId;
    if (enrollmentId) whereClause.enrollmentId = enrollmentId;
    if (status) whereClause.status = status;
    // Nested course filters
    if (subjectId) whereClause['$course.subjectId$'] = subjectId;
    if (year) whereClause['$course.year$'] = year;
    if (semester) whereClause['$course.semester$'] = semester;

    // Date filters
    if (date) {
      whereClause.date = date;
    } else if (startDate || endDate) {
      whereClause.date = {};
      if (startDate) whereClause.date[Op.gte] = startDate;
      if (endDate) whereClause.date[Op.lte] = endDate;
    }

    const attendance = await Attendance.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Course,
          as: 'course',
          required: true,
          include: [
            {
              model: Subject,
              as: 'subject',
              attributes: ['id', 'name', 'code']
            },
            {
              model: User,
              as: 'faculty',
              attributes: ['id', 'firstName', 'lastName', 'email']
            }
          ]
        },
        {
          model: User,
          as: 'student',
          attributes: ['id', 'firstName', 'lastName', 'email', 'rollNumber']
        },
        {
          model: User,
          as: 'markedByFaculty',
          attributes: ['id', 'firstName', 'lastName', 'email']
        },
        {
          model: Enrollment,
          as: 'enrollment',
          attributes: ['id', 'status']
        }
      ],
      subQuery: false,
      limit: parseInt(limit),
      offset: offset,
      order: [['date', 'DESC'], ['createdAt', 'DESC']]
    });

    res.json({
      success: true,
      data: attendance.rows,
      pagination: {
        total: attendance.count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(attendance.count / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching attendance:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching attendance',
      error: error.message
    });
  }
});

// Get attendance summary for a course
router.get('/summary/:courseId', authenticate, authorize(['admin', 'faculty']), async (req, res) => {
  try {
    const courseId = req.params.courseId;
    const { startDate, endDate } = req.query;
    const user = req.user;

    // Check if faculty can access this course
    const course = await Course.findByPk(courseId);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    if (user.userType === 'faculty' && course.facultyId !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view attendance for courses you teach.'
      });
    }

    // Build date filter
    let dateFilter = {};
    if (startDate || endDate) {
      if (startDate) dateFilter[Op.gte] = startDate;
      if (endDate) dateFilter[Op.lte] = endDate;
    }

    // Get all students enrolled in the course
    const enrollments = await Enrollment.findAll({
      where: {
        courseId,
        status: 'enrolled',
        isActive: true
      },
      include: [
        {
          model: User,
          as: 'student',
          attributes: ['id', 'firstName', 'lastName', 'email', 'rollNumber']
        }
      ]
    });

    // Get attendance records for the course
    const attendanceRecords = await Attendance.findAll({
      where: {
        courseId,
        ...(Object.keys(dateFilter).length > 0 && { date: dateFilter })
      },
      attributes: ['studentId', 'date', 'status'],
      order: [['date', 'ASC']]
    });

    // Calculate attendance summary for each student
    const summary = enrollments.map(enrollment => {
      const studentAttendance = attendanceRecords.filter(
        record => record.studentId === enrollment.studentId
      );

      const totalClasses = attendanceRecords.filter(
        record => record.studentId === enrollment.studentId
      ).length;

      const presentCount = studentAttendance.filter(
        record => record.status === 'present'
      ).length;

      const absentCount = studentAttendance.filter(
        record => record.status === 'absent'
      ).length;

      const lateCount = studentAttendance.filter(
        record => record.status === 'late'
      ).length;

      const excusedCount = studentAttendance.filter(
        record => record.status === 'excused'
      ).length;

      const attendancePercentage = totalClasses > 0 ? 
        ((presentCount + lateCount + excusedCount) / totalClasses) * 100 : 0;

      return {
        student: enrollment.student,
        totalClasses,
        presentCount,
        absentCount,
        lateCount,
        excusedCount,
        attendancePercentage: parseFloat(attendancePercentage.toFixed(2))
      };
    });

    res.json({
      success: true,
      data: {
        course: {
          id: course.id,
          subject: course.subject,
          faculty: course.faculty
        },
        summary,
        dateRange: { startDate, endDate }
      }
    });

  } catch (error) {
    console.error('Error fetching attendance summary:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching attendance summary',
      error: error.message
    });
  }
});

// Mark attendance for a specific date and course
router.post('/mark', authenticate, authorize(['faculty']), async (req, res) => {
  try {
    const { courseId, date, attendanceData } = req.body;
    const user = req.user;

    // Validate required fields
    if (!courseId || !date || !attendanceData || !Array.isArray(attendanceData)) {
      return res.status(400).json({
        success: false,
        message: 'courseId, date, and attendanceData (array) are required'
      });
    }

    // Check if course exists and faculty has access
    const course = await Course.findByPk(courseId);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    if (course.facultyId !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only mark attendance for courses you teach.'
      });
    }

    const results = {
      successful: [],
      failed: [],
      updated: [],
      total: attendanceData.length
    };

    for (const item of attendanceData) {
      const { enrollmentId, studentId, status, timeIn, timeOut, notes } = item;

      try {
        // Validate enrollment
        const enrollment = await Enrollment.findOne({
          where: {
            id: enrollmentId,
            studentId,
            courseId,
            status: 'enrolled',
            isActive: true
          }
        });

        if (!enrollment) {
          results.failed.push({ 
            enrollmentId, 
            studentId, 
            reason: 'Invalid enrollment or student not enrolled in course' 
          });
          continue;
        }

        // Check if attendance already exists for this date
        const existingAttendance = await Attendance.findOne({
          where: {
            enrollmentId,
            courseId,
            studentId,
            date
          }
        });

        if (existingAttendance) {
          // Update existing record
          await existingAttendance.update({
            status,
            timeIn: timeIn || null,
            timeOut: timeOut || null,
            notes: notes || null,
            markedBy: user.id,
            markedAt: new Date()
          });

          results.updated.push({ enrollmentId, studentId, status: 'updated' });
        } else {
          // Create new attendance record
          await Attendance.create({
            enrollmentId,
            courseId,
            studentId,
            date,
            status,
            timeIn: timeIn || null,
            timeOut: timeOut || null,
            notes: notes || null,
            markedBy: user.id,
            markedAt: new Date()
          });

          results.successful.push({ enrollmentId, studentId, status: 'marked' });
        }

      } catch (error) {
        results.failed.push({ 
          enrollmentId, 
          studentId, 
          reason: error.message 
        });
      }
    }

    res.json({
      success: true,
      message: `Attendance marked. ${results.successful.length} new records, ${results.updated.length} updated, ${results.failed.length} failed.`,
      data: results
    });

  } catch (error) {
    console.error('Error marking attendance:', error);
    res.status(500).json({
      success: false,
      message: 'Error marking attendance',
      error: error.message
    });
  }
});

// Get attendance for a specific student
router.get('/student/:studentId', authenticate, async (req, res) => {
  try {
    const studentId = req.params.studentId;
    const { 
      courseId, 
      startDate, 
      endDate,
      page = 1,
      limit = 20 
    } = req.query;

    const user = req.user;
    const offset = (page - 1) * limit;

    // Permission check
    if (user.userType === 'student' && parseInt(studentId) !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Students can only view their own attendance.'
      });
    }

    let whereClause = { studentId };

    // Apply filters
    if (courseId) whereClause.courseId = courseId;

    if (startDate || endDate) {
      whereClause.date = {};
      if (startDate) whereClause.date[Op.gte] = startDate;
      if (endDate) whereClause.date[Op.lte] = endDate;
    }

    // For faculty, only show attendance from courses they teach
    if (user.userType === 'faculty') {
      whereClause['$course.facultyId$'] = user.id;
    }

    const attendance = await Attendance.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Course,
          as: 'course',
          include: [
            {
              model: Subject,
              as: 'subject',
              attributes: ['id', 'name', 'code']
            },
            {
              model: User,
              as: 'faculty',
              attributes: ['id', 'firstName', 'lastName', 'email']
            }
          ]
        },
        {
          model: User,
          as: 'student',
          attributes: ['id', 'firstName', 'lastName', 'email', 'rollNumber']
        }
      ],
      limit: parseInt(limit),
      offset: offset,
      order: [['date', 'DESC']]
    });

    // Calculate attendance statistics
    const stats = {
      totalClasses: attendance.count,
      presentCount: attendance.rows.filter(record => record.status === 'present').length,
      absentCount: attendance.rows.filter(record => record.status === 'absent').length,
      lateCount: attendance.rows.filter(record => record.status === 'late').length,
      excusedCount: attendance.rows.filter(record => record.status === 'excused').length
    };

    stats.attendancePercentage = stats.totalClasses > 0 ? 
      ((stats.presentCount + stats.lateCount + stats.excusedCount) / stats.totalClasses) * 100 : 0;
    stats.attendancePercentage = parseFloat(stats.attendancePercentage.toFixed(2));

    res.json({
      success: true,
      data: attendance.rows,
      stats,
      pagination: {
        total: attendance.count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(attendance.count / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching student attendance:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching student attendance',
      error: error.message
    });
  }
});

// Update attendance record
router.put('/:id', authenticate, authorize('faculty', 'admin'), async (req, res) => {
  try {
    const attendanceId = req.params.id;
    const { status, timeIn, timeOut, notes } = req.body;
    const user = req.user;

    const attendance = await Attendance.findByPk(attendanceId, {
      include: [
        {
          model: Course,
          as: 'course'
        }
      ]
    });

    if (!attendance) {
      return res.status(404).json({
        success: false,
        message: 'Attendance record not found'
      });
    }

    // Faculty can only update attendance for their courses
    if (user.userType === 'faculty' && attendance.course.facultyId !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only update attendance for courses you teach.'
      });
    }

    const updateData = {};
    if (status) updateData.status = status;
    if (timeIn !== undefined) updateData.timeIn = timeIn;
    if (timeOut !== undefined) updateData.timeOut = timeOut;
    if (notes !== undefined) updateData.notes = notes;

    // Update marked by and marked at
    updateData.markedBy = user.id;
    updateData.markedAt = new Date();

    await attendance.update(updateData);

    const updatedAttendance = await Attendance.findByPk(attendanceId, {
      include: [
        {
          model: Course,
          as: 'course',
          include: [
            {
              model: Subject,
              as: 'subject',
              attributes: ['id', 'name', 'code']
            }
          ]
        },
        {
          model: User,
          as: 'student',
          attributes: ['id', 'firstName', 'lastName', 'email', 'rollNumber']
        }
      ]
    });

    res.json({
      success: true,
      message: 'Attendance record updated successfully',
      data: updatedAttendance
    });

  } catch (error) {
    console.error('Error updating attendance:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating attendance',
      error: error.message
    });
  }
});

// Delete attendance record
router.delete('/:id', authenticate, authorize('faculty', 'admin'), async (req, res) => {
  try {
    const attendanceId = req.params.id;
    const user = req.user;

    const attendance = await Attendance.findByPk(attendanceId, {
      include: [
        {
          model: Course,
          as: 'course'
        }
      ]
    });

    if (!attendance) {
      return res.status(404).json({
        success: false,
        message: 'Attendance record not found'
      });
    }

    // Faculty can only delete attendance for their courses
    if (user.userType === 'faculty' && attendance.course.facultyId !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only delete attendance for courses you teach.'
      });
    }

    await attendance.destroy();

    res.json({
      success: true,
      message: 'Attendance record deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting attendance:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting attendance',
      error: error.message
    });
  }
});

// Get faculty's subjects for attendance
router.get('/faculty/subjects', authenticate, authorize('faculty'), async (req, res) => {
  try {
    const user = req.user;
    
    // Get all courses taught by this faculty with subject details
    const courses = await Course.findAll({
      where: { facultyId: user.id },
      include: [
        {
          model: Subject,
          as: 'subject',
          attributes: ['id', 'name', 'code', 'year']
        }
      ],
      attributes: ['id', 'year', 'semester', 'subjectId'],
      order: [['year', 'ASC'], ['semester', 'ASC']]
    });

    // Group by subject and collect years/semesters
    const subjectGroups = {};
    
    courses.forEach(course => {
      const subjectId = course.subject.id;
      if (!subjectGroups[subjectId]) {
        subjectGroups[subjectId] = {
          id: course.subject.id,
          name: course.subject.name,
          code: course.subject.code,
          assignments: []
        };
      }
      
      subjectGroups[subjectId].assignments.push({
        courseId: course.id,
        year: course.year,
        semester: course.semester
      });
    });

    let subjects = Object.values(subjectGroups);

    // Fallback: if no courses assigned yet, return department subjects with computed assignments
    if (subjects.length === 0 && user.departmentId) {
      const deptSubjects = await Subject.findAll({ where: { departmentId: user.departmentId, isActive: true }, attributes: ['id', 'name', 'code', 'year'] });
      subjects = deptSubjects.map(s => ({
        id: s.id,
        name: s.name,
        code: s.code,
        assignments: [
          { courseId: null, year: s.year, semester: (s.year - 1) * 2 + 1 },
          { courseId: null, year: s.year, semester: (s.year - 1) * 2 + 2 },
        ]
      }));
    }
    
    res.json({
      success: true,
      data: subjects
    });
  } catch (error) {
    console.error('Error fetching faculty subjects:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching subjects',
      error: error.message
    });
  }
});

module.exports = router;
