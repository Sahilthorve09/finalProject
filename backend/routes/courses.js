const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const { Course, Enrollment, Subject, User, University, Department } = require('../models');
const { Op } = require('sequelize');

// Get all courses with filtering
router.get('/', authenticate, async (req, res) => {
  try {
    const { 
      universityId, 
      departmentId, 
      year, 
      semester, 
      facultyId, 
      academicYear, 
      status = 'active',
      page = 1, 
      limit = 20 
    } = req.query;

    const user = req.user;
    const offset = (page - 1) * limit;

    // Build where clause based on user role and filters
    let whereClause = { isActive: true };

    // Role-based access control
    if (user.userType === 'faculty') {
      whereClause.facultyId = user.id;
    } else if (user.userType === 'student') {
      // Students can only see courses they're enrolled in or from their department/year
      whereClause = {
        ...whereClause,
        [Op.or]: [
          { departmentId: user.departmentId, year: user.year },
          { '$enrollments.studentId$': user.id }
        ]
      };
    } else if (user.userType === 'admin') {
      // Admin can see all courses based on their university
      if (user.universityId) {
        whereClause.universityId = user.universityId;
      }
    }

    // Apply additional filters
    if (universityId) whereClause.universityId = universityId;
    if (departmentId) whereClause.departmentId = departmentId;
    if (year) whereClause.year = year;
    if (semester) whereClause.semester = semester;
    if (facultyId) whereClause.facultyId = facultyId;
    if (academicYear) whereClause.academicYear = academicYear;
    if (status) whereClause.status = status;

    const courses = await Course.findAndCountAll({
      where: whereClause,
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
          model: University,
          as: 'university',
          attributes: ['id', 'name', 'code']
        },
        {
          model: Department,
          as: 'departmentInfo',
          attributes: ['id', 'name', 'code']
        },
        {
          model: Enrollment,
          as: 'enrollments',
          attributes: ['id', 'studentId', 'status'],
          include: [
            {
              model: User,
              as: 'student',
              attributes: ['id', 'firstName', 'lastName', 'email', 'rollNumber']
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
      data: courses.rows,
      pagination: {
        total: courses.count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(courses.count / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching courses:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching courses',
      error: error.message
    });
  }
});

// Get course by ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const courseId = req.params.id;
    const user = req.user;

    const course = await Course.findByPk(courseId, {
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
          model: University,
          as: 'university',
          attributes: ['id', 'name', 'code']
        },
        {
          model: Department,
          as: 'departmentInfo',
          attributes: ['id', 'name', 'code']
        },
        {
          model: Enrollment,
          as: 'enrollments',
          where: user.userType === 'student' ? { studentId: user.id } : {},
          required: false,
          include: [
            {
              model: User,
              as: 'student',
              attributes: ['id', 'firstName', 'lastName', 'email', 'rollNumber']
            }
          ]
        }
      ]
    });

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Check access permissions
    if (user.userType === 'faculty' && course.facultyId !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view courses you teach.'
      });
    }

    if (user.userType === 'student' && 
        course.departmentId !== user.departmentId && 
        !course.enrollments.some(e => e.studentId === user.id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view courses from your department or courses you are enrolled in.'
      });
    }

    res.json({
      success: true,
      data: course
    });

  } catch (error) {
    console.error('Error fetching course:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching course',
      error: error.message
    });
  }
});

// Create new course (Admin only)
router.post('/', authenticate, authorize(['admin']), async (req, res) => {
  try {
    const {
      subjectId,
      facultyId,
      universityId,
      departmentId,
      year,
      semester,
      academicYear,
      maxStudents,
      startDate,
      endDate,
      description
    } = req.body;

    // Validate required fields
    if (!subjectId || !facultyId || !universityId || !departmentId || !year || !semester || !academicYear) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    // Check if faculty exists and is actually faculty
    const faculty = await User.findOne({
      where: { id: facultyId, userType: 'faculty', isActive: true }
    });

    if (!faculty) {
      return res.status(400).json({
        success: false,
        message: 'Invalid faculty member'
      });
    }

    // Check if subject exists
    const subject = await Subject.findOne({
      where: { id: subjectId, universityId, departmentId, isActive: true }
    });

    if (!subject) {
      return res.status(400).json({
        success: false,
        message: 'Invalid subject for this university and department'
      });
    }

    // Check for duplicate course assignment
    const existingCourse = await Course.findOne({
      where: {
        subjectId,
        facultyId,
        academicYear,
        semester,
        isActive: true
      }
    });

    if (existingCourse) {
      return res.status(400).json({
        success: false,
        message: 'This faculty is already assigned to teach this subject in the same academic year and semester'
      });
    }

    const course = await Course.create({
      subjectId,
      facultyId,
      universityId,
      departmentId,
      year,
      semester,
      academicYear,
      maxStudents: maxStudents || 60,
      startDate,
      endDate,
      description,
      currentEnrollment: 0,
      status: 'active'
    });

    const courseWithDetails = await Course.findByPk(course.id, {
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
          model: University,
          as: 'university',
          attributes: ['id', 'name', 'code']
        },
        {
          model: Department,
          as: 'departmentInfo',
          attributes: ['id', 'name', 'code']
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'Course created successfully',
      data: courseWithDetails
    });

  } catch (error) {
    console.error('Error creating course:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating course',
      error: error.message
    });
  }
});

// Update course
router.put('/:id', authenticate, authorize(['admin', 'faculty']), async (req, res) => {
  try {
    const courseId = req.params.id;
    const user = req.user;
    const updateData = req.body;

    const course = await Course.findByPk(courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Faculty can only update their own courses and limited fields
    if (user.userType === 'faculty') {
      if (course.facultyId !== user.id) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You can only update courses you teach.'
        });
      }
      
      // Restrict fields that faculty can update
      const allowedFields = ['description', 'status'];
      const filteredUpdateData = {};
      allowedFields.forEach(field => {
        if (updateData[field] !== undefined) {
          filteredUpdateData[field] = updateData[field];
        }
      });
      updateData = filteredUpdateData;
    }

    await course.update(updateData);

    const updatedCourse = await Course.findByPk(courseId, {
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
          model: University,
          as: 'university',
          attributes: ['id', 'name', 'code']
        },
        {
          model: Department,
          as: 'departmentInfo',
          attributes: ['id', 'name', 'code']
        }
      ]
    });

    res.json({
      success: true,
      message: 'Course updated successfully',
      data: updatedCourse
    });

  } catch (error) {
    console.error('Error updating course:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating course',
      error: error.message
    });
  }
});

// Delete course (Admin only)
router.delete('/:id', authenticate, authorize(['admin']), async (req, res) => {
  try {
    const courseId = req.params.id;

    const course = await Course.findByPk(courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Check if there are active enrollments
    const activeEnrollments = await Enrollment.count({
      where: { courseId, status: 'enrolled' }
    });

    if (activeEnrollments > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete course with active enrollments. Please complete or transfer enrollments first.'
      });
    }

    await course.update({ isActive: false, status: 'cancelled' });

    res.json({
      success: true,
      message: 'Course deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting course:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting course',
      error: error.message
    });
  }
});

module.exports = router;
