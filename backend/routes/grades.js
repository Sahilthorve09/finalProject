const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const { Grade, Enrollment, Course, Subject, User } = require('../models');
const { Op } = require('sequelize');

// Get grades with filtering
router.get('/', authenticate, async (req, res) => {
  try {
    const {
      courseId,
      studentId,
      enrollmentId,
      assessmentType,
      isPublished,
      startDate,
      endDate,
      page = 1,
      limit = 20
    } = req.query;

    const user = req.user;
    const offset = (page - 1) * limit;

    // Build where clause based on user role
    let whereClause = { isActive: true };

    // Role-based access control
    if (user.userType === 'student') {
      whereClause.studentId = user.id;
      whereClause.isPublished = true; // Students can only see published grades
    } else if (user.userType === 'faculty') {
      // Faculty can see grades for courses they teach
      whereClause = {
        ...whereClause,
        '$course.facultyId$': user.id
      };
    }

    // Apply additional filters
    if (courseId) whereClause.courseId = courseId;
    if (studentId) whereClause.studentId = studentId;
    if (enrollmentId) whereClause.enrollmentId = enrollmentId;
    if (assessmentType) whereClause.assessmentType = assessmentType;
    if (isPublished !== undefined && user.userType !== 'student') {
      whereClause.isPublished = isPublished === 'true';
    }

    // Date filters
    if (startDate || endDate) {
      whereClause.assessmentDate = {};
      if (startDate) whereClause.assessmentDate[Op.gte] = startDate;
      if (endDate) whereClause.assessmentDate[Op.lte] = endDate;
    }

    const grades = await Grade.findAndCountAll({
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
        },
        {
          model: User,
          as: 'gradedByFaculty',
          attributes: ['id', 'firstName', 'lastName', 'email']
        },
        {
          model: Enrollment,
          as: 'enrollment',
          attributes: ['id', 'status']
        }
      ],
      limit: parseInt(limit),
      offset: offset,
      order: [['assessmentDate', 'DESC'], ['createdAt', 'DESC']]
    });

    res.json({
      success: true,
      data: grades.rows,
      pagination: {
        total: grades.count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(grades.count / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching grades:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching grades',
      error: error.message
    });
  }
});

// Get grade by ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const gradeId = req.params.id;
    const user = req.user;

    const grade = await Grade.findByPk(gradeId, {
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
        },
        {
          model: User,
          as: 'gradedByFaculty',
          attributes: ['id', 'firstName', 'lastName', 'email']
        },
        {
          model: Enrollment,
          as: 'enrollment',
          attributes: ['id', 'status']
        }
      ]
    });

    if (!grade) {
      return res.status(404).json({
        success: false,
        message: 'Grade not found'
      });
    }

    // Check access permissions
    if (user.userType === 'student') {
      if (grade.studentId !== user.id || !grade.isPublished) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You can only view your own published grades.'
        });
      }
    } else if (user.userType === 'faculty') {
      if (grade.course.facultyId !== user.id) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You can only view grades for courses you teach.'
        });
      }
    }

    res.json({
      success: true,
      data: grade
    });

  } catch (error) {
    console.error('Error fetching grade:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching grade',
      error: error.message
    });
  }
});

// Create new grade (Faculty only)
router.post('/', authenticate, authorize(['faculty']), async (req, res) => {
  try {
    const {
      enrollmentId,
      courseId,
      studentId,
      assessmentType,
      assessmentName,
      maxMarks,
      obtainedMarks,
      grade,
      gradePoints,
      weightage,
      assessmentDate,
      submissionDate,
      feedback,
      isPublished = false
    } = req.body;

    const user = req.user;

    // Validate required fields
    if (!enrollmentId || !courseId || !studentId || !assessmentType || !assessmentName || !maxMarks || obtainedMarks === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: enrollmentId, courseId, studentId, assessmentType, assessmentName, maxMarks, obtainedMarks'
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
        message: 'Access denied. You can only create grades for courses you teach.'
      });
    }

    // Verify enrollment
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
      return res.status(400).json({
        success: false,
        message: 'Invalid enrollment or student not enrolled in course'
      });
    }

    // Check for duplicate assessment
    const existingGrade = await Grade.findOne({
      where: {
        enrollmentId,
        courseId,
        studentId,
        assessmentName,
        isActive: true
      }
    });

    if (existingGrade) {
      return res.status(400).json({
        success: false,
        message: 'Grade already exists for this assessment. Use update instead.'
      });
    }

    const gradeData = {
      enrollmentId,
      courseId,
      studentId,
      assessmentType,
      assessmentName,
      maxMarks,
      obtainedMarks,
      grade,
      gradePoints,
      weightage: weightage || 100,
      assessmentDate: assessmentDate || new Date(),
      submissionDate,
      gradedDate: new Date(),
      gradedBy: user.id,
      feedback,
      isPublished
    };

    const newGrade = await Grade.create(gradeData);

    const gradeWithDetails = await Grade.findByPk(newGrade.id, {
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
        },
        {
          model: User,
          as: 'gradedByFaculty',
          attributes: ['id', 'firstName', 'lastName', 'email']
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'Grade created successfully',
      data: gradeWithDetails
    });

  } catch (error) {
    console.error('Error creating grade:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating grade',
      error: error.message
    });
  }
});

// Update grade (Faculty only)
router.put('/:id', authenticate, authorize(['faculty']), async (req, res) => {
  try {
    const gradeId = req.params.id;
    const user = req.user;
    const updateData = req.body;

    const grade = await Grade.findByPk(gradeId, {
      include: [
        {
          model: Course,
          as: 'course'
        }
      ]
    });

    if (!grade) {
      return res.status(404).json({
        success: false,
        message: 'Grade not found'
      });
    }

    // Faculty can only update grades for their courses
    if (grade.course.facultyId !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only update grades for courses you teach.'
      });
    }

    // Update graded date and graded by
    updateData.gradedDate = new Date();
    updateData.gradedBy = user.id;

    await grade.update(updateData);

    const updatedGrade = await Grade.findByPk(gradeId, {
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
        },
        {
          model: User,
          as: 'gradedByFaculty',
          attributes: ['id', 'firstName', 'lastName', 'email']
        }
      ]
    });

    res.json({
      success: true,
      message: 'Grade updated successfully',
      data: updatedGrade
    });

  } catch (error) {
    console.error('Error updating grade:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating grade',
      error: error.message
    });
  }
});

// Publish/unpublish grade
router.put('/:id/publish', authenticate, authorize(['faculty']), async (req, res) => {
  try {
    const gradeId = req.params.id;
    const { isPublished } = req.body;
    const user = req.user;

    const grade = await Grade.findByPk(gradeId, {
      include: [
        {
          model: Course,
          as: 'course'
        }
      ]
    });

    if (!grade) {
      return res.status(404).json({
        success: false,
        message: 'Grade not found'
      });
    }

    // Faculty can only publish grades for their courses
    if (grade.course.facultyId !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only publish grades for courses you teach.'
      });
    }

    await grade.update({ isPublished: isPublished === true });

    res.json({
      success: true,
      message: `Grade ${isPublished ? 'published' : 'unpublished'} successfully`
    });

  } catch (error) {
    console.error('Error publishing grade:', error);
    res.status(500).json({
      success: false,
      message: 'Error publishing grade',
      error: error.message
    });
  }
});

// Bulk publish grades for a course
router.put('/course/:courseId/publish', authenticate, authorize(['faculty']), async (req, res) => {
  try {
    const courseId = req.params.courseId;
    const { assessmentType, assessmentName, isPublished = true } = req.body;
    const user = req.user;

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
        message: 'Access denied. You can only publish grades for courses you teach.'
      });
    }

    // Build where clause
    let whereClause = {
      courseId,
      isActive: true
    };

    if (assessmentType) whereClause.assessmentType = assessmentType;
    if (assessmentName) whereClause.assessmentName = assessmentName;

    const [updatedCount] = await Grade.update(
      { isPublished },
      { where: whereClause }
    );

    res.json({
      success: true,
      message: `${updatedCount} grades ${isPublished ? 'published' : 'unpublished'} successfully`
    });

  } catch (error) {
    console.error('Error bulk publishing grades:', error);
    res.status(500).json({
      success: false,
      message: 'Error bulk publishing grades',
      error: error.message
    });
  }
});

// Get grade summary for a student
router.get('/student/:studentId/summary', authenticate, async (req, res) => {
  try {
    const studentId = req.params.studentId;
    const { courseId } = req.query;
    const user = req.user;

    // Permission check
    if (user.userType === 'student' && parseInt(studentId) !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Students can only view their own grade summary.'
      });
    }

    let whereClause = {
      studentId,
      isActive: true
    };

    // Students can only see published grades
    if (user.userType === 'student') {
      whereClause.isPublished = true;
    }

    // For faculty, only show grades from courses they teach
    if (user.userType === 'faculty') {
      whereClause['$course.facultyId$'] = user.id;
    }

    if (courseId) whereClause.courseId = courseId;

    const grades = await Grade.findAll({
      where: whereClause,
      include: [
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
      ],
      order: [['assessmentDate', 'DESC']]
    });

    // Group grades by course
    const gradesByCourse = grades.reduce((acc, grade) => {
      const courseId = grade.courseId;
      if (!acc[courseId]) {
        acc[courseId] = {
          course: grade.course,
          grades: [],
          summary: {
            totalAssessments: 0,
            totalMarks: 0,
            obtainedMarks: 0,
            averagePercentage: 0,
            weightedAverage: 0
          }
        };
      }
      acc[courseId].grades.push(grade);
      return acc;
    }, {});

    // Calculate summaries
    Object.keys(gradesByCourse).forEach(courseId => {
      const courseData = gradesByCourse[courseId];
      const grades = courseData.grades;

      courseData.summary.totalAssessments = grades.length;
      courseData.summary.totalMarks = grades.reduce((sum, g) => sum + parseFloat(g.maxMarks), 0);
      courseData.summary.obtainedMarks = grades.reduce((sum, g) => sum + parseFloat(g.obtainedMarks), 0);
      
      if (courseData.summary.totalMarks > 0) {
        courseData.summary.averagePercentage = (courseData.summary.obtainedMarks / courseData.summary.totalMarks) * 100;
      }

      // Calculate weighted average
      const totalWeight = grades.reduce((sum, g) => sum + parseFloat(g.weightage || 100), 0);
      const weightedSum = grades.reduce((sum, g) => {
        const percentage = (parseFloat(g.obtainedMarks) / parseFloat(g.maxMarks)) * 100;
        return sum + (percentage * parseFloat(g.weightage || 100));
      }, 0);
      
      if (totalWeight > 0) {
        courseData.summary.weightedAverage = weightedSum / totalWeight;
      }

      courseData.summary.averagePercentage = parseFloat(courseData.summary.averagePercentage.toFixed(2));
      courseData.summary.weightedAverage = parseFloat(courseData.summary.weightedAverage.toFixed(2));
    });

    res.json({
      success: true,
      data: gradesByCourse
    });

  } catch (error) {
    console.error('Error fetching grade summary:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching grade summary',
      error: error.message
    });
  }
});

// Delete grade (Faculty only)
router.delete('/:id', authenticate, authorize(['faculty']), async (req, res) => {
  try {
    const gradeId = req.params.id;
    const user = req.user;

    const grade = await Grade.findByPk(gradeId, {
      include: [
        {
          model: Course,
          as: 'course'
        }
      ]
    });

    if (!grade) {
      return res.status(404).json({
        success: false,
        message: 'Grade not found'
      });
    }

    // Faculty can only delete grades for their courses
    if (grade.course.facultyId !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only delete grades for courses you teach.'
      });
    }

    await grade.update({ isActive: false });

    res.json({
      success: true,
      message: 'Grade deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting grade:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting grade',
      error: error.message
    });
  }
});

// Get course grade statistics (Faculty/Admin only)
router.get('/course/:courseId/stats', authenticate, authorize(['faculty', 'admin']), async (req, res) => {
  try {
    const courseId = req.params.courseId;
    const { assessmentType } = req.query;
    const user = req.user;

    // Check if course exists and faculty has access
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
        message: 'Access denied. You can only view statistics for courses you teach.'
      });
    }

    let whereClause = {
      courseId,
      isActive: true,
      isPublished: true
    };

    if (assessmentType) whereClause.assessmentType = assessmentType;

    const grades = await Grade.findAll({
      where: whereClause,
      attributes: ['percentage', 'gradePoints', 'assessmentType']
    });

    if (grades.length === 0) {
      return res.json({
        success: true,
        data: {
          totalGrades: 0,
          averagePercentage: 0,
          averageGradePoints: 0,
          distribution: {
            'A+': 0, 'A': 0, 'B+': 0, 'B': 0, 'C+': 0, 'C': 0, 'D': 0, 'F': 0
          },
          assessmentTypeBreakdown: {}
        }
      });
    }

    // Calculate statistics
    const totalGrades = grades.length;
    const totalPercentage = grades.reduce((sum, g) => sum + parseFloat(g.percentage || 0), 0);
    const totalGradePoints = grades.reduce((sum, g) => sum + parseFloat(g.gradePoints || 0), 0);

    const averagePercentage = parseFloat((totalPercentage / totalGrades).toFixed(2));
    const averageGradePoints = parseFloat((totalGradePoints / totalGrades).toFixed(2));

    // Grade distribution
    const distribution = {
      'A+': 0, 'A': 0, 'B+': 0, 'B': 0, 'C+': 0, 'C': 0, 'D': 0, 'F': 0
    };

    grades.forEach(grade => {
      const percentage = parseFloat(grade.percentage || 0);
      if (percentage >= 90) distribution['A+']++;
      else if (percentage >= 80) distribution['A']++;
      else if (percentage >= 70) distribution['B+']++;
      else if (percentage >= 60) distribution['B']++;
      else if (percentage >= 50) distribution['C+']++;
      else if (percentage >= 40) distribution['C']++;
      else if (percentage >= 35) distribution['D']++;
      else distribution['F']++;
    });

    // Assessment type breakdown
    const assessmentTypeBreakdown = grades.reduce((acc, grade) => {
      const type = grade.assessmentType;
      if (!acc[type]) {
        acc[type] = { count: 0, averagePercentage: 0 };
      }
      acc[type].count++;
      return acc;
    }, {});

    // Calculate averages for each assessment type
    Object.keys(assessmentTypeBreakdown).forEach(type => {
      const typeGrades = grades.filter(g => g.assessmentType === type);
      const totalPerc = typeGrades.reduce((sum, g) => sum + parseFloat(g.percentage || 0), 0);
      assessmentTypeBreakdown[type].averagePercentage = parseFloat((totalPerc / typeGrades.length).toFixed(2));
    });

    res.json({
      success: true,
      data: {
        totalGrades,
        averagePercentage,
        averageGradePoints,
        distribution,
        assessmentTypeBreakdown
      }
    });

  } catch (error) {
    console.error('Error fetching course grade statistics:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching course grade statistics',
      error: error.message
    });
  }
});

module.exports = router;
