const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { 
  User, 
  Course, 
  Enrollment, 
  Attendance, 
  Grade, 
  Subject, 
  Department, 
  University,
  Notification,
  Exam,
  ExamResult
} = require('../models');
const { Op, fn, col, literal } = require('sequelize');

// Get role-specific dashboard data
router.get('/', authenticate, async (req, res) => {
  try {
    const user = req.user;
    let dashboardData = {};

    switch (user.userType) {
      case 'admin':
        dashboardData = await getAdminDashboard(user);
        break;
      case 'faculty':
        dashboardData = await getFacultyDashboard(user);
        break;
      case 'student':
        dashboardData = await getStudentDashboard(user);
        break;
      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid user type'
        });
    }

    res.json({
      success: true,
      data: dashboardData
    });

  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard data',
      error: error.message
    });
  }
});

// Admin Dashboard
async function getAdminDashboard(user) {
  const whereClause = user.universityId ? { universityId: user.universityId } : {};

  // Overview Statistics
  const totalStudents = await User.count({
    where: { 
      userType: 'student', 
      isActive: true,
      ...(user.universityId && { universityId: user.universityId })
    }
  });

  const totalFaculty = await User.count({
    where: { 
      userType: 'faculty', 
      isActive: true,
      ...(user.universityId && { universityId: user.universityId })
    }
  });

  const totalCourses = await Course.count({
    where: { 
      isActive: true, 
      status: 'active',
      ...whereClause
    }
  });

  const totalDepartments = await Department.count({
    where: { 
      isActive: true,
      ...(user.universityId && { universityId: user.universityId })
    }
  });

  // Enrollment Statistics
  const totalEnrollments = await Enrollment.count({
    where: { status: 'enrolled', isActive: true },
    include: user.universityId ? [{
      model: Course,
      as: 'course',
      where: { universityId: user.universityId }
    }] : []
  });

  // Recent Activities
  const recentStudents = await User.findAll({
    where: { 
      userType: 'student', 
      isActive: true,
      ...(user.universityId && { universityId: user.universityId })
    },
    attributes: ['id', 'firstName', 'lastName', 'email', 'admissionDate', 'createdAt'],
    include: [
      {
        model: Department,
        as: 'departmentInfo',
        attributes: ['name', 'code']
      }
    ],
    order: [['createdAt', 'DESC']],
    limit: 10
  });

  // Department-wise enrollment
  const departmentEnrollments = await Department.findAll({
    where: user.universityId ? { universityId: user.universityId } : {},
    include: [
      {
        model: User,
        as: 'users',
        where: { userType: 'student', isActive: true },
        attributes: [],
        required: false
      }
    ],
    attributes: [
      'id',
      'name',
      'code',
      [fn('COUNT', col('users.id')), 'studentCount']
    ],
    group: ['Department.id'],
    order: [[literal('studentCount'), 'DESC']]
  });

  // Year-wise distribution
  const yearDistribution = await User.findAll({
    where: { 
      userType: 'student', 
      isActive: true,
      ...(user.universityId && { universityId: user.universityId })
    },
    attributes: [
      'year',
      [fn('COUNT', col('id')), 'count']
    ],
    group: ['year'],
    order: [['year', 'ASC']]
  });

  // Recent notifications
  const recentNotifications = await Notification.findAll({
    where: {
      senderId: user.id,
      isActive: true
    },
    attributes: ['id', 'title', 'type', 'targetRole', 'createdAt'],
    order: [['createdAt', 'DESC']],
    limit: 5
  });

  // Monthly student admissions trend (last 6 months)
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const admissionTrend = await User.findAll({
    where: {
      userType: 'student',
      isActive: true,
      admissionDate: { [Op.gte]: sixMonthsAgo },
      ...(user.universityId && { universityId: user.universityId })
    },
    attributes: [
      [fn('DATE_FORMAT', col('admission_date'), '%Y-%m'), 'month'],
      [fn('COUNT', col('id')), 'count']
    ],
    group: [literal('month')],
    order: [['month', 'ASC']]
  });

  return {
    overview: {
      totalStudents,
      totalFaculty,
      totalCourses,
      totalDepartments,
      totalEnrollments
    },
    recentStudents,
    departmentEnrollments,
    yearDistribution,
    recentNotifications,
    admissionTrend
  };
}

// Faculty Dashboard
async function getFacultyDashboard(user) {
  // Faculty's courses
  const myCourses = await Course.findAll({
    where: {
      facultyId: user.id,
      isActive: true,
      status: 'active'
    },
    include: [
      {
        model: Subject,
        as: 'subject',
        attributes: ['name', 'code', 'credits']
      },
      {
        model: Department,
        as: 'departmentInfo',
        attributes: ['name', 'code']
      },
      {
        model: Enrollment,
        as: 'enrollments',
        where: { status: 'enrolled', isActive: true },
        attributes: ['id'],
        required: false
      }
    ],
    order: [['createdAt', 'DESC']]
  });

  // Total students across all courses
  const totalStudents = await Enrollment.count({
    where: { status: 'enrolled', isActive: true },
    include: [{
      model: Course,
      as: 'course',
      where: { facultyId: user.id, isActive: true }
    }]
  });

  // Recent attendance summary
  const recentAttendance = await Attendance.findAll({
    where: {
      markedBy: user.id,
      date: { [Op.gte]: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } // Last 7 days
    },
    include: [
      {
        model: Course,
        as: 'course',
        include: [{
          model: Subject,
          as: 'subject',
          attributes: ['name', 'code']
        }]
      }
    ],
    attributes: [
      'date',
      [fn('COUNT', col('Attendance.id')), 'totalRecords'],
      [fn('COUNT', literal("CASE WHEN status = 'present' THEN 1 END")), 'presentCount'],
      [fn('COUNT', literal("CASE WHEN status = 'absent' THEN 1 END")), 'absentCount']
    ],
    group: ['date', 'course.id'],
    order: [['date', 'DESC']]
  });

  // Upcoming assessments (grades not yet created/published)
  const upcomingAssessments = await Grade.findAll({
    where: {
      gradedBy: user.id,
      isPublished: false,
      isActive: true
    },
    include: [
      {
        model: Course,
        as: 'course',
        include: [{
          model: Subject,
          as: 'subject',
          attributes: ['name', 'code']
        }]
      },
      {
        model: User,
        as: 'student',
        attributes: ['firstName', 'lastName', 'rollNumber']
      }
    ],
    order: [['assessmentDate', 'ASC']],
    limit: 10
  });

  // Grade distribution across courses
  const gradeDistribution = await Grade.findAll({
    where: {
      gradedBy: user.id,
      isPublished: true,
      isActive: true
    },
    attributes: [
      'courseId',
      [fn('AVG', col('percentage')), 'averagePercentage'],
      [fn('COUNT', col('id')), 'totalGrades']
    ],
    include: [{
      model: Course,
      as: 'course',
      attributes: ['id'],
      include: [{
        model: Subject,
        as: 'subject',
        attributes: ['name', 'code']
      }]
    }],
    group: ['courseId'],
    having: literal('COUNT(id) > 0')
  });

  // Recent notifications sent
  const recentNotifications = await Notification.findAll({
    where: {
      senderId: user.id,
      isActive: true
    },
    attributes: ['id', 'title', 'type', 'targetRole', 'createdAt'],
    order: [['createdAt', 'DESC']],
    limit: 5
  });

  return {
    overview: {
      totalCourses: myCourses.length,
      totalStudents,
      totalSubjects: myCourses.length, // Assuming one subject per course
      activeEnrollments: totalStudents
    },
    myCourses,
    recentAttendance,
    upcomingAssessments,
    gradeDistribution,
    recentNotifications
  };
}

// Student Dashboard
async function getStudentDashboard(user) {
  // Student's enrollments
  const myEnrollments = await Enrollment.findAll({
    where: {
      studentId: user.id,
      status: 'enrolled',
      isActive: true
    },
    include: [
      {
        model: Course,
        as: 'course',
        include: [
          {
            model: Subject,
            as: 'subject',
            attributes: ['name', 'code', 'credits']
          },
          {
            model: User,
            as: 'faculty',
            attributes: ['firstName', 'lastName', 'email']
          }
        ]
      }
    ],
    order: [['enrollmentDate', 'DESC']]
  });

  // Recent attendance
  const recentAttendance = await Attendance.findAll({
    where: {
      studentId: user.id,
      date: { [Op.gte]: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } // Last 30 days
    },
    include: [{
      model: Course,
      as: 'course',
      include: [{
        model: Subject,
        as: 'subject',
        attributes: ['name', 'code']
      }]
    }],
    order: [['date', 'DESC']],
    limit: 10
  });

  // Attendance statistics
  const attendanceStats = await Attendance.findAll({
    where: { studentId: user.id },
    attributes: [
      [fn('COUNT', col('id')), 'totalClasses'],
      [fn('COUNT', literal("CASE WHEN status = 'present' THEN 1 END")), 'presentCount'],
      [fn('COUNT', literal("CASE WHEN status = 'absent' THEN 1 END")), 'absentCount'],
      [fn('COUNT', literal("CASE WHEN status = 'late' THEN 1 END")), 'lateCount'],
      [fn('COUNT', literal("CASE WHEN status = 'excused' THEN 1 END")), 'excusedCount']
    ],
    raw: true
  });

  const stats = attendanceStats[0] || {
    totalClasses: 0,
    presentCount: 0,
    absentCount: 0,
    lateCount: 0,
    excusedCount: 0
  };

  const attendancePercentage = stats.totalClasses > 0 ? 
    ((stats.presentCount + stats.lateCount + stats.excusedCount) / stats.totalClasses) * 100 : 0;

  // Recent grades
  const recentGrades = await Grade.findAll({
    where: {
      studentId: user.id,
      isPublished: true,
      isActive: true
    },
    include: [
      {
        model: Course,
        as: 'course',
        include: [{
          model: Subject,
          as: 'subject',
          attributes: ['name', 'code']
        }]
      }
    ],
    order: [['gradedDate', 'DESC']],
    limit: 10
  });

  // Grade summary by course (legacy academic grades). Kept for backward compatibility
  const gradeSummary = await Grade.findAll({
    where: {
      studentId: user.id,
      isPublished: true,
      isActive: true
    },
    attributes: [
      'courseId',
      [fn('AVG', col('percentage')), 'averagePercentage'],
      [fn('COUNT', col('id')), 'totalAssessments']
    ],
    include: [{
      model: Course,
      as: 'course',
      attributes: ['id'],
      include: [{
        model: Subject,
        as: 'subject',
        attributes: ['name', 'code']
      }]
    }],
    group: ['courseId'],
    having: literal('COUNT(id) > 0')
  });

  // Placement test performance (new)
  // Recent placement results for the student
  const placementRecent = await ExamResult.findAll({
    where: { studentId: user.id, isActive: true },
    include: [{
      model: Exam,
      as: 'exam',
      attributes: ['id','title','subject','department','year','semester','duration'],
      where: { subject: 'Placement' }
    }],
    order: [['createdAt','DESC']],
    limit: 10
  });

  // Overall placement performance
  const placementAggRows = await ExamResult.findAll({
    where: { studentId: user.id, isActive: true },
    include: [{ model: Exam, as: 'exam', attributes: [], where: { subject: 'Placement' } }],
    attributes: [
      [fn('COUNT', col('ExamResult.id')), 'attempts'],
      [fn('AVG', col('percentage')), 'averagePercentage'],
      [fn('MAX', col('percentage')), 'bestPercentage'],
      [fn('SUM', literal("CASE WHEN passed = 1 THEN 1 ELSE 0 END")), 'passes']
    ],
    raw: true
  });
  const placementAgg = placementAggRows && placementAggRows[0] ? placementAggRows[0] : { attempts: 0, averagePercentage: 0, bestPercentage: 0, passes: 0 };
  const attemptsNum = Number(placementAgg.attempts || 0);
  const passRate = attemptsNum > 0 ? (Number(placementAgg.passes || 0) / attemptsNum) * 100 : 0;

  // Leaderboard: top performers in same department/year (last 30 days)
  const lbStart = new Date();
  lbStart.setDate(lbStart.getDate() - 30);

  const leaderboard = await ExamResult.findAll({
    where: { isActive: true, createdAt: { [Op.gte]: lbStart } },
    include: [
      { model: Exam, as: 'exam', attributes: [], where: { subject: 'Placement' } },
      { 
        model: User, 
        as: 'student', 
        attributes: [],
        where: { 
          userType: 'student', 
          isActive: true,
          ...(user.departmentId ? { departmentId: user.departmentId } : {}),
          ...(user.year ? { year: user.year } : {})
        }
      }
    ],
    attributes: [
      'studentId',
      [fn('AVG', col('percentage')), 'avgPercentage'],
      [fn('COUNT', col('ExamResult.id')), 'attempts']
    ],
    group: ['studentId'],
    order: [[literal('avgPercentage'), 'DESC'], [literal('attempts'), 'DESC']],
    limit: 10,
    raw: true
  });

  // Resolve student names for leaderboard
  const leaderIds = leaderboard.map(r => r.studentId);
  const leaderUsers = leaderIds.length ? await User.findAll({ where: { id: leaderIds }, attributes: ['id','firstName','lastName'] }) : [];
  const leaderNameMap = new Map(leaderUsers.map(u => [u.id, `${u.firstName || ''} ${u.lastName || ''}`.trim()]));
  const leaderboardTop = leaderboard.map(r => ({
    studentId: r.studentId,
    name: leaderNameMap.get(r.studentId) || `Student #${r.studentId}`,
    avgPercentage: Number(r.avgPercentage || 0),
    attempts: Number(r.attempts || 0)
  }));

  // Unread notifications
  const unreadNotifications = await Notification.count({
    where: {
      isActive: true,
      isRead: false,
      [Op.or]: [
        { recipientId: user.id },
        {
          recipientId: null,
          [Op.and]: [
            { targetRole: { [Op.in]: [user.userType, 'all'] } },
            user.universityId ? 
              { universityId: { [Op.in]: [user.universityId, null] } } : 
              { universityId: null },
            user.departmentId ? 
              { departmentId: { [Op.in]: [user.departmentId, null] } } : 
              { departmentId: null },
            user.year ? 
              { year: { [Op.in]: [user.year, null] } } : 
              { year: null }
          ]
        }
      ]
    }
  });

  // Upcoming schedule (next 7 days)
  // This would require schedule data - for now returning empty array
  const upcomingSchedule = [];

  return {
    overview: {
      totalCourses: myEnrollments.length,
      totalCredits: myEnrollments.reduce((sum, e) => sum + (e.course.subject.credits || 0), 0),
      attendancePercentage: parseFloat(attendancePercentage.toFixed(2)),
      unreadNotifications
    },
    myEnrollments,
    recentAttendance,
    attendanceStats: {
      ...stats,
      attendancePercentage: parseFloat(attendancePercentage.toFixed(2))
    },
    // Legacy academic grades (kept for compatibility)
    recentGrades,
    gradeSummary,
    // New placement-focused section
    placement: {
      overview: {
        attempts: attemptsNum,
        averagePercentage: parseFloat(Number(placementAgg.averagePercentage || 0).toFixed(2)),
        bestPercentage: parseFloat(Number(placementAgg.bestPercentage || 0).toFixed(2)),
        passRate: parseFloat(passRate.toFixed(2))
      },
      recentResults: placementRecent.map(r => ({
        id: r.id,
        examId: r.examId,
        examTitle: r.exam?.title,
        percentage: Number(r.percentage || 0),
        passed: !!r.passed,
        createdAt: r.createdAt
      }))
    },
    leaderboard: {
      scope: { departmentId: user.departmentId || null, year: user.year || null, range: 'last-30-days' },
      top: leaderboardTop
    },
    upcomingSchedule
  };
}

// Get analytics data (Admin only)
router.get('/analytics', authenticate, async (req, res) => {
  try {
    const user = req.user;
    
    if (user.userType !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin access required.'
      });
    }

    const { timeframe = '30d', departmentId, year } = req.query;
    const whereClause = user.universityId ? { universityId: user.universityId } : {};

    // Date range based on timeframe
    let dateFilter = {};
    const now = new Date();
    switch (timeframe) {
      case '7d':
        dateFilter = { [Op.gte]: new Date(now - 7 * 24 * 60 * 60 * 1000) };
        break;
      case '30d':
        dateFilter = { [Op.gte]: new Date(now - 30 * 24 * 60 * 60 * 1000) };
        break;
      case '90d':
        dateFilter = { [Op.gte]: new Date(now - 90 * 24 * 60 * 60 * 1000) };
        break;
      case '1y':
        dateFilter = { [Op.gte]: new Date(now - 365 * 24 * 60 * 60 * 1000) };
        break;
      default:
        dateFilter = { [Op.gte]: new Date(now - 30 * 24 * 60 * 60 * 1000) };
    }

    // Enrollment trends
    const enrollmentTrends = await Enrollment.findAll({
      where: {
        enrollmentDate: dateFilter,
        status: 'enrolled'
      },
      include: [{
        model: Course,
        as: 'course',
        where: whereClause
      }],
      attributes: [
        [fn('DATE', col('enrollment_date')), 'date'],
        [fn('COUNT', col('Enrollment.id')), 'count']
      ],
      group: [literal('date')],
      order: [['date', 'ASC']]
    });

    // Attendance trends
    const attendanceTrends = await Attendance.findAll({
      where: {
        date: dateFilter
      },
      include: [{
        model: Course,
        as: 'course',
        where: whereClause
      }],
      attributes: [
        'date',
        [fn('COUNT', col('Attendance.id')), 'totalRecords'],
        [fn('AVG', literal("CASE WHEN status = 'present' THEN 1 ELSE 0 END")), 'attendanceRate']
      ],
      group: ['date'],
      order: [['date', 'ASC']]
    });

    // Grade performance
    const gradePerformance = await Grade.findAll({
      where: {
        gradedDate: dateFilter,
        isPublished: true,
        isActive: true
      },
      include: [{
        model: Course,
        as: 'course',
        where: whereClause
      }],
      attributes: [
        [fn('DATE', col('graded_date')), 'date'],
        [fn('AVG', col('percentage')), 'averagePercentage'],
        [fn('COUNT', col('Grade.id')), 'totalGrades']
      ],
      group: [literal('date')],
      order: [['date', 'ASC']]
    });

    // Department performance comparison
    const departmentPerformance = await Department.findAll({
      where: user.universityId ? { universityId: user.universityId } : {},
      include: [
        {
          model: User,
          as: 'users',
          where: { userType: 'student', isActive: true },
          attributes: [],
          required: false
        }
      ],
      attributes: [
        'id',
        'name',
        'code',
        [fn('COUNT', col('users.id')), 'studentCount']
      ],
      group: ['Department.id'],
      order: [['name', 'ASC']]
    });

    res.json({
      success: true,
      data: {
        enrollmentTrends,
        attendanceTrends,
        gradePerformance,
        departmentPerformance,
        timeframe
      }
    });

  } catch (error) {
    console.error('Error fetching analytics data:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching analytics data',
      error: error.message
    });
  }
});

module.exports = router;
