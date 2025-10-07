const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const { Exam, Question, ExamSession, ExamResult, User } = require('../models');
const { Op } = require('sequelize');

// Create new exam (Admin/Faculty only)
router.post('/', authenticate, authorize(['admin', 'faculty']), async (req, res) => {
  try {
    const {
      title,
      description,
      subject,
      department,
      year,
      semester,
      examType,
      totalMarks,
      passingMarks,
      duration,
      startTime,
      endTime,
      instructions,
      allowLateSubmission,
      lateSubmissionPenalty,
      maxAttempts,
      shuffleQuestions,
      shuffleOptions,
      showResultsImmediately,
      allowReviewAfterSubmission,
      questions
    } = req.body;

    // Create the exam
    const exam = await Exam.create({
      title,
      description,
      subject,
      department,
      year,
      semester,
      examType,
      totalMarks,
      passingMarks,
      duration,
      startTime: new Date(startTime),
      endTime: new Date(endTime),
      instructions,
      allowLateSubmission: allowLateSubmission || false,
      lateSubmissionPenalty: lateSubmissionPenalty || 10,
      maxAttempts: maxAttempts || 1,
      shuffleQuestions: shuffleQuestions || false,
      shuffleOptions: shuffleOptions || false,
      showResultsImmediately: showResultsImmediately || false,
      allowReviewAfterSubmission: allowReviewAfterSubmission || true,
      createdBy: req.user.id,
      isPublished: false
    });

    // Add questions if provided
    if (questions && Array.isArray(questions)) {
      const questionData = questions.map((q, index) => ({
        examId: exam.id,
        questionText: q.questionText,
        questionType: q.questionType || 'multiple-choice',
        marks: q.marks || 1,
        orderIndex: q.orderIndex || index + 1,
        options: q.options || null,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation || null,
        difficulty: q.difficulty || 'medium',
        tags: q.tags || null,
        attachments: q.attachments || null,
        isRequired: q.isRequired !== false
      }));

      await Question.bulkCreate(questionData);
    }

    // Fetch the complete exam with questions
    const completeExam = await Exam.findByPk(exam.id, {
      include: [
        {
          model: Question,
          as: 'questions',
          where: { isActive: true },
          required: false,
          order: [['orderIndex', 'ASC']]
        },
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'firstName', 'lastName', 'email']
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'Exam created successfully',
      data: completeExam
    });

  } catch (error) {
    console.error('Error creating exam:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating exam',
      error: error.message
    });
  }
});

// Get all exams (with filters)
router.get('/', authenticate, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      department,
      year,
      semester,
      examType,
      subject,
      isPublished,
      createdBy
    } = req.query;

    const offset = (page - 1) * limit;
    const whereClause = { isActive: true };

    // Apply filters
    if (department) whereClause.department = department;
    if (year) whereClause.year = parseInt(year);
    if (semester) whereClause.semester = parseInt(semester);
    if (examType) whereClause.examType = examType;
    if (subject) whereClause.subject = subject;
    if (isPublished !== undefined) whereClause.isPublished = isPublished === 'true';
    if (createdBy) whereClause.createdBy = parseInt(createdBy);

    // Students can only see published exams for their department/year
    if (req.user.userType === 'student') {
      whereClause.isPublished = true;
      whereClause.department = req.user.department;
      whereClause.year = req.user.year;
    }

    const exams = await Exam.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'firstName', 'lastName', 'email']
        },
        {
          model: Question,
          as: 'questions',
          where: { isActive: true },
          required: false,
          attributes: ['id', 'questionType', 'marks', 'orderIndex'],
          order: [['orderIndex', 'ASC']]
        }
      ],
      limit: parseInt(limit),
      offset: offset,
      order: [['createdAt', 'DESC']]
    });

    // Calculate question count and total marks for each exam
    const examsWithStats = exams.rows.map(exam => {
      const examData = exam.toJSON();
      examData.questionCount = examData.questions ? examData.questions.length : 0;
      examData.calculatedTotalMarks = examData.questions ? 
        examData.questions.reduce((sum, q) => sum + q.marks, 0) : 0;
      
      // For students, don't show questions details
      if (req.user.userType === 'student') {
        delete examData.questions;
      }
      
      return examData;
    });

    res.json({
      success: true,
      data: examsWithStats,
      pagination: {
        total: exams.count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(exams.count / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching exams:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching exams',
      error: error.message
    });
  }
});

// Get exam by ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const examId = req.params.id;
    
    const exam = await Exam.findByPk(examId, {
      include: [
        {
          model: Question,
          as: 'questions',
          where: { isActive: true },
          required: false,
          order: [['orderIndex', 'ASC']]
        },
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'firstName', 'lastName', 'email']
        }
      ]
    });

    if (!exam || !exam.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Exam not found'
      });
    }

    // Check permissions
    if (req.user.userType === 'student') {
      if (!exam.isPublished) {
        return res.status(403).json({
          success: false,
          message: 'This exam is not yet published'
        });
      }
      if (exam.department !== req.user.department || exam.year !== req.user.year) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. This exam is not for your department/year.'
        });
      }
    }

    const examData = exam.toJSON();
    
    // For students taking exam, hide correct answers and explanations
    if (req.user.userType === 'student') {
      if (examData.questions) {
        examData.questions = examData.questions.map(q => ({
          ...q,
          correctAnswer: undefined,
          explanation: undefined
        }));
      }
    }

    res.json({
      success: true,
      data: examData
    });

  } catch (error) {
    console.error('Error fetching exam:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching exam',
      error: error.message
    });
  }
});

// Update exam (Admin/Faculty only)
router.put('/:id', authenticate, authorize(['admin', 'faculty']), async (req, res) => {
  try {
    const examId = req.params.id;
    const updateData = req.body;

    const exam = await Exam.findByPk(examId);
    if (!exam || !exam.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Exam not found'
      });
    }

    // Check if user can modify this exam
    if (req.user.userType === 'faculty' && exam.createdBy !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only modify exams you created'
      });
    }

    // Update exam details
    delete updateData.questions; // Handle questions separately
    updateData.updatedBy = req.user.id;
    
    await exam.update(updateData);

    // Fetch updated exam
    const updatedExam = await Exam.findByPk(examId, {
      include: [
        {
          model: Question,
          as: 'questions',
          where: { isActive: true },
          required: false,
          order: [['orderIndex', 'ASC']]
        },
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'firstName', 'lastName', 'email']
        }
      ]
    });

    res.json({
      success: true,
      message: 'Exam updated successfully',
      data: updatedExam
    });

  } catch (error) {
    console.error('Error updating exam:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating exam',
      error: error.message
    });
  }
});

// Delete exam (Admin only)
router.delete('/:id', authenticate, authorize(['admin']), async (req, res) => {
  try {
    const examId = req.params.id;
    
    const exam = await Exam.findByPk(examId);
    if (!exam) {
      return res.status(404).json({
        success: false,
        message: 'Exam not found'
      });
    }

    // Soft delete
    await exam.update({ isActive: false });

    res.json({
      success: true,
      message: 'Exam deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting exam:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting exam',
      error: error.message
    });
  }
});

// Publish/Unpublish exam (Admin/Faculty only)
router.patch('/:id/publish', authenticate, authorize(['admin', 'faculty']), async (req, res) => {
  try {
    const examId = req.params.id;
    const { isPublished } = req.body;

    const exam = await Exam.findByPk(examId);
    if (!exam || !exam.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Exam not found'
      });
    }

    // Check if user can modify this exam
    if (req.user.userType === 'faculty' && exam.createdBy !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only modify exams you created'
      });
    }

    // Check if exam has questions before publishing
    if (isPublished) {
      const questionCount = await Question.count({
        where: { examId: examId, isActive: true }
      });

      if (questionCount === 0) {
        return res.status(400).json({
          success: false,
          message: 'Cannot publish exam without questions'
        });
      }
    }

    await exam.update({ 
      isPublished: isPublished,
      updatedBy: req.user.id
    });

    res.json({
      success: true,
      message: `Exam ${isPublished ? 'published' : 'unpublished'} successfully`,
      data: { isPublished }
    });

  } catch (error) {
    console.error('Error updating exam status:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating exam status',
      error: error.message
    });
  }
});

// Get exam statistics (Admin/Faculty only)
router.get('/:id/stats', authenticate, authorize(['admin', 'faculty']), async (req, res) => {
  try {
    const examId = req.params.id;

    const exam = await Exam.findByPk(examId);
    if (!exam || !exam.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Exam not found'
      });
    }

    // Get basic stats
    const totalSessions = await ExamSession.count({
      where: { examId: examId, isActive: true }
    });

    const completedSessions = await ExamSession.count({
      where: { 
        examId: examId, 
        status: ['submitted', 'auto-submitted'],
        isActive: true 
      }
    });

    const inProgressSessions = await ExamSession.count({
      where: { 
        examId: examId, 
        status: 'in-progress',
        isActive: true 
      }
    });

    const averageScore = await ExamResult.findOne({
      where: { examId: examId, isActive: true },
      attributes: [
        [require('sequelize').fn('AVG', require('sequelize').col('percentage')), 'avgPercentage'],
        [require('sequelize').fn('MAX', require('sequelize').col('percentage')), 'maxPercentage'],
        [require('sequelize').fn('MIN', require('sequelize').col('percentage')), 'minPercentage']
      ],
      raw: true
    });

    const passCount = await ExamResult.count({
      where: { 
        examId: examId, 
        passed: true,
        isActive: true 
      }
    });

    const needsGrading = await ExamSession.count({
      where: { 
        examId: examId, 
        needsManualGrading: true,
        status: ['submitted', 'auto-submitted'],
        isActive: true 
      }
    });

    const stats = {
      totalAttempts: totalSessions,
      completedAttempts: completedSessions,
      inProgressAttempts: inProgressSessions,
      pendingGrading: needsGrading,
      averageScore: parseFloat(averageScore?.avgPercentage || 0).toFixed(2),
      highestScore: parseFloat(averageScore?.maxPercentage || 0).toFixed(2),
      lowestScore: parseFloat(averageScore?.minPercentage || 0).toFixed(2),
      passRate: completedSessions > 0 ? ((passCount / completedSessions) * 100).toFixed(2) : 0,
      passCount: passCount
    };

    res.json({
      success: true,
      data: stats
    });

  } catch (error) {
    console.error('Error fetching exam stats:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching exam statistics',
      error: error.message
    });
  }
});

module.exports = router;
