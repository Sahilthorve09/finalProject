const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const { Enrollment, Course, Subject, User, University, Department } = require('../models');
const { Op } = require('sequelize');

// Get all enrollments with filtering
router.get('/', authenticate, async (req, res) => {
  try {
    const { 
      studentId, 
      courseId, 
      status, 
      academicYear,
      departmentId,
      year,
      semester,
      page = 1, 
      limit = 20 
    } = req.query;

    const user = req.user;
    const offset = (page - 1) * limit;

    // Build where clause based on user role and filters
    let whereClause = { isActive: true };

    // Role-based access control
    if (user.userType === 'student') {
      whereClause.studentId = user.id;
    } else if (user.userType === 'faculty') {
      // Faculty can see enrollments for courses they teach
      whereClause = {
        ...whereClause,
        '$course.facultyId$': user.id
      };
    } else if (user.userType === 'admin') {
      // Admin can see enrollments based on their university
      if (user.universityId) {
        whereClause = {
          ...whereClause,
          '$course.universityId$': user.universityId
        };
      }
    }

    // Apply additional filters
    if (studentId) whereClause.studentId = studentId;
    if (courseId) whereClause.courseId = courseId;
    if (status) whereClause.status = status;

    const enrollments = await Enrollment.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'student',
          attributes: ['id', 'firstName', 'lastName', 'email', 'rollNumber', 'year']
        },
        {
          model: Course,
          as: 'course',
          where: {
            ...(academicYear && { academicYear }),
            ...(departmentId && { departmentId }),
            ...(year && { year }),
            ...(semester && { semester })
          },
          include: [
            {
              model: Subject,
              as: 'subject',
              attributes: ['id', 'name', 'code', 'credits']
            },
            {
              model: User,
              as: 'faculty',
              attributes: ['id', 'firstName', 'lastName', 'email']
            },
            {
              model: Department,
              as: 'departmentInfo',
              attributes: ['id', 'name', 'code']
            },
            {
              model: University,
              as: 'university',
              attributes: ['id', 'name', 'code']
            }
          ]
        }
      ],
      limit: parseInt(limit),
      offset: offset,
      order: [['createdAt', 'DESC']]
    });

    res.json({
      success: true,
      data: enrollments.rows,
      pagination: {
        total: enrollments.count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(enrollments.count / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching enrollments:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching enrollments',
      error: error.message
    });
  }
});

// Get enrollment by ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const enrollmentId = req.params.id;
    const user = req.user;

    const enrollment = await Enrollment.findByPk(enrollmentId, {
      include: [
        {
          model: User,
          as: 'student',
          attributes: ['id', 'firstName', 'lastName', 'email', 'rollNumber', 'year']
        },
        {
          model: Course,
          as: 'course',
          include: [
            {
              model: Subject,
              as: 'subject',
              attributes: ['id', 'name', 'code', 'credits']
            },
            {
              model: User,
              as: 'faculty',
              attributes: ['id', 'firstName', 'lastName', 'email']
            },
            {
              model: Department,
              as: 'departmentInfo',
              attributes: ['id', 'name', 'code']
            },
            {
              model: University,
              as: 'university',
              attributes: ['id', 'name', 'code']
            }
          ]
        }
      ]
    });

    if (!enrollment) {
      return res.status(404).json({
        success: false,
        message: 'Enrollment not found'
      });
    }

    // Check access permissions
    if (user.userType === 'student' && enrollment.studentId !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own enrollments.'
      });
    }

    if (user.userType === 'faculty' && enrollment.course.facultyId !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view enrollments for courses you teach.'
      });
    }

    if (user.userType === 'admin' && user.universityId && enrollment.course.universityId !== user.universityId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view enrollments from your university.'
      });
    }

    res.json({
      success: true,
      data: enrollment
    });

  } catch (error) {
    console.error('Error fetching enrollment:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching enrollment',
      error: error.message
    });
  }
});

// Create new enrollment (Student self-enrollment or Admin)
router.post('/', authenticate, async (req, res) => {
  try {
    const { studentId, courseId } = req.body;
    const user = req.user;

    let actualStudentId = studentId;
    
    // If student is enrolling themselves
    if (user.userType === 'student') {
      actualStudentId = user.id;
    }

    // Validate required fields
    if (!actualStudentId || !courseId) {
      return res.status(400).json({
        success: false,
        message: 'Student ID and Course ID are required'
      });
    }

    // Check if student exists and is actually a student
    const student = await User.findOne({
      where: { id: actualStudentId, userType: 'student', isActive: true }
    });

    if (!student) {
      return res.status(400).json({
        success: false,
        message: 'Invalid student'
      });
    }

    // Check if course exists and is active
    const course = await Course.findOne({
      where: { id: courseId, isActive: true, status: 'active' }
    });

    if (!course) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or inactive course'
      });
    }

    // Check if student is from same department/year as course (unless admin override)
    if (user.userType !== 'admin') {
      if (student.departmentId !== course.departmentId || student.year !== course.year) {
        return res.status(400).json({
          success: false,
          message: 'Students can only enroll in courses from their department and year'
        });
      }
    }

    // Check if enrollment already exists
    const existingEnrollment = await Enrollment.findOne({
      where: { studentId: actualStudentId, courseId }
    });

    if (existingEnrollment) {
      if (existingEnrollment.status === 'enrolled') {
        return res.status(400).json({
          success: false,
          message: 'Student is already enrolled in this course'
        });
      } else if (existingEnrollment.status === 'dropped') {
        // Re-enroll dropped student
        await existingEnrollment.update({
          status: 'enrolled',
          enrollmentDate: new Date(),
          isActive: true
        });

        // Update course enrollment count
        await course.increment('currentEnrollment');

        const updatedEnrollment = await Enrollment.findByPk(existingEnrollment.id, {
          include: [
            {
              model: User,
              as: 'student',
              attributes: ['id', 'firstName', 'lastName', 'email', 'rollNumber']
            },
            {
              model: Course,
              as: 'course',
              include: [
                {
                  model: Subject,
                  as: 'subject',
                  attributes: ['id', 'name', 'code', 'credits']
                }
              ]
            }
          ]
        });

        return res.json({
          success: true,
          message: 'Student re-enrolled successfully',
          data: updatedEnrollment
        });
      }
    }

    // Check if course has available slots
    if (course.currentEnrollment >= course.maxStudents) {
      return res.status(400).json({
        success: false,
        message: 'Course is full. No available slots.'
      });
    }

    // Create new enrollment
    const enrollment = await Enrollment.create({
      studentId: actualStudentId,
      courseId,
      enrollmentDate: new Date(),
      status: 'enrolled'
    });

    // Update course enrollment count
    await course.increment('currentEnrollment');

    const enrollmentWithDetails = await Enrollment.findByPk(enrollment.id, {
      include: [
        {
          model: User,
          as: 'student',
          attributes: ['id', 'firstName', 'lastName', 'email', 'rollNumber']
        },
        {
          model: Course,
          as: 'course',
          include: [
            {
              model: Subject,
              as: 'subject',
              attributes: ['id', 'name', 'code', 'credits']
            },
            {
              model: User,
              as: 'faculty',
              attributes: ['id', 'firstName', 'lastName', 'email']
            }
          ]
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'Student enrolled successfully',
      data: enrollmentWithDetails
    });

  } catch (error) {
    console.error('Error creating enrollment:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating enrollment',
      error: error.message
    });
  }
});

// Update enrollment status
router.put('/:id', authenticate, authorize(['admin', 'faculty']), async (req, res) => {
  try {
    const enrollmentId = req.params.id;
    const { status, grade, gradePoints, attendance } = req.body;
    const user = req.user;

    const enrollment = await Enrollment.findByPk(enrollmentId, {
      include: [
        {
          model: Course,
          as: 'course'
        }
      ]
    });

    if (!enrollment) {
      return res.status(404).json({
        success: false,
        message: 'Enrollment not found'
      });
    }

    // Faculty can only update enrollments for their courses
    if (user.userType === 'faculty' && enrollment.course.facultyId !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only update enrollments for courses you teach.'
      });
    }

    const updateData = {};
    if (status) updateData.status = status;
    if (grade) updateData.grade = grade;
    if (gradePoints) updateData.gradePoints = gradePoints;
    if (attendance) updateData.attendance = attendance;

    // If dropping or completing, update course enrollment count
    if (status && status !== enrollment.status) {
      if (status === 'dropped' && enrollment.status === 'enrolled') {
        await enrollment.course.decrement('currentEnrollment');
      } else if (status === 'enrolled' && enrollment.status === 'dropped') {
        await enrollment.course.increment('currentEnrollment');
      }
    }

    await enrollment.update(updateData);

    const updatedEnrollment = await Enrollment.findByPk(enrollmentId, {
      include: [
        {
          model: User,
          as: 'student',
          attributes: ['id', 'firstName', 'lastName', 'email', 'rollNumber']
        },
        {
          model: Course,
          as: 'course',
          include: [
            {
              model: Subject,
              as: 'subject',
              attributes: ['id', 'name', 'code', 'credits']
            }
          ]
        }
      ]
    });

    res.json({
      success: true,
      message: 'Enrollment updated successfully',
      data: updatedEnrollment
    });

  } catch (error) {
    console.error('Error updating enrollment:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating enrollment',
      error: error.message
    });
  }
});

// Delete enrollment (Admin only)
router.delete('/:id', authenticate, authorize(['admin']), async (req, res) => {
  try {
    const enrollmentId = req.params.id;

    const enrollment = await Enrollment.findByPk(enrollmentId, {
      include: [
        {
          model: Course,
          as: 'course'
        }
      ]
    });

    if (!enrollment) {
      return res.status(404).json({
        success: false,
        message: 'Enrollment not found'
      });
    }

    // Update course enrollment count if student was enrolled
    if (enrollment.status === 'enrolled') {
      await enrollment.course.decrement('currentEnrollment');
    }

    await enrollment.update({ isActive: false, status: 'dropped' });

    res.json({
      success: true,
      message: 'Enrollment deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting enrollment:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting enrollment',
      error: error.message
    });
  }
});

// Bulk enroll students (Admin only)
router.post('/bulk', authenticate, authorize(['admin']), async (req, res) => {
  try {
    const { studentIds, courseId } = req.body;

    if (!studentIds || !Array.isArray(studentIds) || !courseId) {
      return res.status(400).json({
        success: false,
        message: 'studentIds (array) and courseId are required'
      });
    }

    const course = await Course.findOne({
      where: { id: courseId, isActive: true, status: 'active' }
    });

    if (!course) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or inactive course'
      });
    }

    const results = {
      successful: [],
      failed: [],
      total: studentIds.length
    };

    for (const studentId of studentIds) {
      try {
        // Check if student exists
        const student = await User.findOne({
          where: { id: studentId, userType: 'student', isActive: true }
        });

        if (!student) {
          results.failed.push({ studentId, reason: 'Student not found' });
          continue;
        }

        // Check if already enrolled
        const existingEnrollment = await Enrollment.findOne({
          where: { studentId, courseId }
        });

        if (existingEnrollment && existingEnrollment.status === 'enrolled') {
          results.failed.push({ studentId, reason: 'Already enrolled' });
          continue;
        }

        // Check course capacity
        if (course.currentEnrollment >= course.maxStudents) {
          results.failed.push({ studentId, reason: 'Course is full' });
          continue;
        }

        // Create or update enrollment
        if (existingEnrollment) {
          await existingEnrollment.update({
            status: 'enrolled',
            enrollmentDate: new Date(),
            isActive: true
          });
        } else {
          await Enrollment.create({
            studentId,
            courseId,
            enrollmentDate: new Date(),
            status: 'enrolled'
          });
        }

        await course.increment('currentEnrollment');
        results.successful.push({ studentId, status: 'enrolled' });

      } catch (error) {
        results.failed.push({ studentId, reason: error.message });
      }
    }

    res.json({
      success: true,
      message: `Bulk enrollment completed. ${results.successful.length} successful, ${results.failed.length} failed.`,
      data: results
    });

  } catch (error) {
    console.error('Error in bulk enrollment:', error);
    res.status(500).json({
      success: false,
      message: 'Error in bulk enrollment',
      error: error.message
    });
  }
});

module.exports = router;
