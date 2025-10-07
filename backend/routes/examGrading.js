const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const { Exam, Question, ExamSession, ExamResult, User } = require('../models');
const { Op } = require('sequelize');

// Get exam submissions for grading (Admin/Faculty only)
router.get('/:examId/submissions', authenticate, authorize(['admin', 'faculty']), async (req, res) => {
  try {
    const examId = req.params.examId;
    const {
      page = 1,
      limit = 20,
      status,
      needsGrading,
      studentName,
      sortBy = 'submittedAt',
      sortOrder = 'desc'
    } = req.query;

    const offset = (page - 1) * limit;

    // Check exam exists and user has permission
    const exam = await Exam.findByPk(examId);
    if (!exam || !exam.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Exam not found'
      });
    }

    // Faculty can only access exams they created
    if (req.user.userType === 'faculty' && exam.createdBy !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only access exams you created'
      });
    }

    // Build where clause for sessions
    const sessionWhere = { 
      examId: examId, 
      isActive: true,
      status: ['submitted', 'auto-submitted']
    };

    if (status) {
      sessionWhere.status = status;
    }

    if (needsGrading === 'true') {
      sessionWhere.needsManualGrading = true;
    }

    // Build include for student search
    const studentInclude = {
      model: User,
      as: 'student',
      attributes: ['id', 'firstName', 'lastName', 'email', 'rollNumber', 'studentId']
    };

    if (studentName) {
      studentInclude.where = {
        [Op.or]: [
          { firstName: { [Op.like]: `%${studentName}%` } },
          { lastName: { [Op.like]: `%${studentName}%` } },
          { rollNumber: { [Op.like]: `%${studentName}%` } },
          { studentId: { [Op.like]: `%${studentName}%` } }
        ]
      };
    }

    const submissions = await ExamSession.findAndCountAll({
      where: sessionWhere,
      include: [
        studentInclude,
        {
          model: Exam,
          as: 'exam',
          attributes: ['id', 'title', 'totalMarks', 'passingMarks']
        },
        {
          model: ExamResult,
          as: 'result',
          required: false,
          include: [
            {
              model: User,
              as: 'grader',
              attributes: ['id', 'firstName', 'lastName'],
              required: false
            }
          ]
        }
      ],
      limit: parseInt(limit),
      offset: offset,
      order: [[sortBy, sortOrder.toUpperCase()]]
    });

    res.json({
      success: true,
      data: submissions.rows,
      pagination: {
        total: submissions.count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(submissions.count / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching exam submissions:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching exam submissions',
      error: error.message
    });
  }
});

// Get detailed submission for grading (Admin/Faculty only)
router.get('/session/:sessionId/details', authenticate, authorize(['admin', 'faculty']), async (req, res) => {
  try {
    const sessionId = req.params.sessionId;

    const session = await ExamSession.findByPk(sessionId, {
      include: [
        {
          model: User,
          as: 'student',
          attributes: ['id', 'firstName', 'lastName', 'email', 'rollNumber', 'studentId', 'department', 'year']
        },
        {
          model: Exam,
          as: 'exam',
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
              attributes: ['id', 'firstName', 'lastName']
            }
          ]
        },
        {
          model: ExamResult,
          as: 'result',
          required: false,
          include: [
            {
              model: User,
              as: 'grader',
              attributes: ['id', 'firstName', 'lastName'],
              required: false
            }
          ]
        }
      ]
    });

    if (!session || !session.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Exam session not found'
      });
    }

    // Check permissions
    if (req.user.userType === 'faculty' && session.exam.createdBy !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only access sessions for exams you created'
      });
    }

    // Prepare response data
    const sessionData = session.toJSON();
    const responses = session.responses || {};
    
    // Add response details to each question
    if (sessionData.exam.questions) {
      sessionData.exam.questions = sessionData.exam.questions.map(question => ({
        ...question,
        studentResponse: responses[question.id] || null,
        isCorrect: responses[question.id] && responses[question.id].answer === question.correctAnswer
      }));
    }

    res.json({
      success: true,
      data: sessionData
    });

  } catch (error) {
    console.error('Error fetching session details:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching session details',
      error: error.message
    });
  }
});

// Grade exam manually (Admin/Faculty only)
router.post('/session/:sessionId/grade', authenticate, authorize(['admin', 'faculty']), async (req, res) => {
  try {
    const sessionId = req.params.sessionId;
    const {
      questionWiseMarks,
      bonusMarks = 0,
      penaltyMarks = 0,
      feedback,
      strengths,
      weaknesses,
      suggestions,
      publishImmediately = false
    } = req.body;

    // Get session with exam and questions
    const session = await ExamSession.findByPk(sessionId, {
      include: [
        {
          model: Exam,
          as: 'exam',
          include: [
            {
              model: Question,
              as: 'questions',
              where: { isActive: true },
              required: false
            }
          ]
        },
        {
          model: ExamResult,
          as: 'result',
          required: false
        }
      ]
    });

    if (!session || !session.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Exam session not found'
      });
    }

    // Check permissions
    if (req.user.userType === 'faculty' && session.exam.createdBy !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only grade sessions for exams you created'
      });
    }

    // Calculate total marks (prefer actual sum of question marks if available)
    const computedTotal = Array.isArray(session.exam.questions) && session.exam.questions.length
      ? session.exam.questions.reduce((sum, q) => sum + (q.marks || 0), 0)
      : null;
    const totalMarks = (computedTotal ?? session.exam.totalMarks) || 0;
    let obtainedMarks = 0;
    let autoGradedMarks = 0;
    let manualGradedMarks = 0;

    // Process question-wise marks
    const processedQuestionMarks = {};
    
    for (const question of session.exam.questions) {
      const questionId = question.id.toString();
      let questionMarks = 0;

      if (questionWiseMarks && questionWiseMarks[questionId] !== undefined) {
        // Manual grading provided
        questionMarks = parseFloat(questionWiseMarks[questionId]) || 0;
        manualGradedMarks += questionMarks;
      } else {
        // Use auto-graded marks if available
        const response = session.responses[questionId];
        if (response && response.answer === question.correctAnswer) {
          questionMarks = question.marks;
          autoGradedMarks += questionMarks;
        }
      }

      processedQuestionMarks[questionId] = questionMarks;
      obtainedMarks += questionMarks;
    }

    // Add bonus marks and subtract penalty marks
    obtainedMarks += parseFloat(bonusMarks) || 0;
    obtainedMarks -= parseFloat(penaltyMarks) || 0;

    // Apply late submission penalty if applicable
    if (session.penaltyApplied > 0) {
      obtainedMarks = obtainedMarks * ((100 - session.penaltyApplied) / 100);
    }

    // Ensure marks don't exceed total or go below 0
    obtainedMarks = Math.max(0, Math.min(obtainedMarks, totalMarks));

    // Calculate percentage and determine grade
    const percentage = totalMarks > 0 ? (obtainedMarks / totalMarks) * 100 : 0;
    const passed = percentage >= ((session.exam.passingMarks / totalMarks) * 100);

    let grade = 'F';
    if (percentage >= 90) grade = 'A+';
    else if (percentage >= 80) grade = 'A';
    else if (percentage >= 70) grade = 'B+';
    else if (percentage >= 60) grade = 'B';
    else if (percentage >= 50) grade = 'C+';
    else if (percentage >= 40) grade = 'C';

    // Create or update result
    const resultData = {
      examSessionId: sessionId,
      examId: session.exam.id,
      studentId: session.studentId,
      totalMarks: totalMarks,
      obtainedMarks: obtainedMarks,
      percentage: percentage,
      grade: grade,
      passed: passed,
      questionWiseMarks: processedQuestionMarks,
      autoGradedMarks: autoGradedMarks,
      manualGradedMarks: manualGradedMarks,
      bonusMarks: parseFloat(bonusMarks) || 0,
      penaltyMarks: parseFloat(penaltyMarks) || 0,
      feedback: feedback || null,
      strengths: strengths || [],
      weaknesses: weaknesses || [],
      suggestions: suggestions || null,
      gradedBy: req.user.id,
      gradedAt: new Date(),
      isPublished: publishImmediately
    };

    let result;
    if (session.result) {
      // Update existing result
      result = await session.result.update(resultData);
    } else {
      // Create new result
      result = await ExamResult.create(resultData);
    }

    // Update session status
    await session.update({
      autoGraded: false,
      needsManualGrading: false
    });

    // Fetch complete result with relationships
    const completeResult = await ExamResult.findByPk(result.id, {
      include: [
        {
          model: User,
          as: 'student',
          attributes: ['id', 'firstName', 'lastName', 'rollNumber', 'studentId']
        },
        {
          model: User,
          as: 'grader',
          attributes: ['id', 'firstName', 'lastName']
        },
        {
          model: Exam,
          as: 'exam',
          attributes: ['id', 'title', 'totalMarks', 'passingMarks']
        }
      ]
    });

    res.json({
      success: true,
      message: `Exam graded successfully${publishImmediately ? ' and published' : ''}`,
      data: completeResult
    });

  } catch (error) {
    console.error('Error grading exam:', error);
    res.status(500).json({
      success: false,
      message: 'Error grading exam',
      error: error.message
    });
  }
});

// Publish exam results (Admin/Faculty only)
router.patch('/exam/:examId/publish-results', authenticate, authorize(['admin', 'faculty']), async (req, res) => {
  try {
    const examId = req.params.examId;
    const { publishAll = false, resultIds = [] } = req.body;

    // Check exam exists and user has permission
    const exam = await Exam.findByPk(examId);
    if (!exam || !exam.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Exam not found'
      });
    }

    if (req.user.userType === 'faculty' && exam.createdBy !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only publish results for exams you created'
      });
    }

    let whereClause = { 
      examId: examId, 
      isActive: true,
      isPublished: false 
    };

    if (!publishAll && resultIds.length > 0) {
      whereClause.id = { [Op.in]: resultIds };
    }

    const [updatedCount] = await ExamResult.update(
      { 
        isPublished: true,
        publishedAt: new Date()
      },
      { where: whereClause }
    );

    res.json({
      success: true,
      message: `${updatedCount} exam results published successfully`,
      data: { publishedCount: updatedCount }
    });

  } catch (error) {
    console.error('Error publishing exam results:', error);
    res.status(500).json({
      success: false,
      message: 'Error publishing exam results',
      error: error.message
    });
  }
});

// Get exam results analytics (Admin/Faculty only)
router.get('/:examId/analytics', authenticate, authorize(['admin', 'faculty']), async (req, res) => {
  try {
    const examId = req.params.examId;

    // Check exam exists and user has permission
    const exam = await Exam.findByPk(examId);
    if (!exam || !exam.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Exam not found'
      });
    }

    if (req.user.userType === 'faculty' && exam.createdBy !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only view analytics for exams you created'
      });
    }

    // Get basic statistics
    const totalSubmissions = await ExamSession.count({
      where: { examId: examId, status: ['submitted', 'auto-submitted'], isActive: true }
    });

    const totalResults = await ExamResult.count({
      where: { examId: examId, isActive: true }
    });

    const passedCount = await ExamResult.count({
      where: { examId: examId, passed: true, isActive: true }
    });

    // Get score distribution
    const scoreDistribution = await ExamResult.findAll({
      where: { examId: examId, isActive: true },
      attributes: [
        [require('sequelize').fn('CASE',
          require('sequelize').fn('WHEN', require('sequelize').col('percentage'), { [Op.gte]: 90 }, 'A+'),
          require('sequelize').fn('WHEN', require('sequelize').col('percentage'), { [Op.gte]: 80 }, 'A'),
          require('sequelize').fn('WHEN', require('sequelize').col('percentage'), { [Op.gte]: 70 }, 'B+'),
          require('sequelize').fn('WHEN', require('sequelize').col('percentage'), { [Op.gte]: 60 }, 'B'),
          require('sequelize').fn('WHEN', require('sequelize').col('percentage'), { [Op.gte]: 50 }, 'C+'),
          require('sequelize').fn('WHEN', require('sequelize').col('percentage'), { [Op.gte]: 40 }, 'C'),
          'F'
        ), 'gradeCategory'],
        [require('sequelize').fn('COUNT', '*'), 'count']
      ],
      group: ['gradeCategory'],
      raw: true
    });

    // Get average scores
    const averageScores = await ExamResult.findOne({
      where: { examId: examId, isActive: true },
      attributes: [
        [require('sequelize').fn('AVG', require('sequelize').col('percentage')), 'avgPercentage'],
        [require('sequelize').fn('MAX', require('sequelize').col('percentage')), 'maxPercentage'],
        [require('sequelize').fn('MIN', require('sequelize').col('percentage')), 'minPercentage'],
        [require('sequelize').fn('STDDEV', require('sequelize').col('percentage')), 'stdDeviation']
      ],
      raw: true
    });

    // Get question-wise analytics
    const questionAnalytics = await ExamSession.findAll({
      where: { examId: examId, status: ['submitted', 'auto-submitted'], isActive: true },
      attributes: ['responses'],
      raw: true
    });

    // Process question-wise statistics
    const questionStats = {};
    const exam_questions = await Question.findAll({
      where: { examId: examId, isActive: true },
      order: [['orderIndex', 'ASC']]
    });

    exam_questions.forEach(question => {
      questionStats[question.id] = {
        questionText: question.questionText,
        questionType: question.questionType,
        marks: question.marks,
        totalAttempts: 0,
        correctAnswers: 0,
        incorrectAnswers: 0,
        noResponse: 0,
        accuracy: 0
      };
    });

    questionAnalytics.forEach(session => {
      const responses = session.responses || {};
      
      exam_questions.forEach(question => {
        const stats = questionStats[question.id];
        const response = responses[question.id];
        
        if (response && response.answer) {
          stats.totalAttempts++;
          if (response.answer === question.correctAnswer) {
            stats.correctAnswers++;
          } else {
            stats.incorrectAnswers++;
          }
        } else {
          stats.noResponse++;
        }
        
        stats.accuracy = stats.totalAttempts > 0 ? 
          (stats.correctAnswers / stats.totalAttempts * 100).toFixed(2) : 0;
      });
    });

    const analytics = {
      overview: {
        totalSubmissions: totalSubmissions,
        totalGraded: totalResults,
        pendingGrading: totalSubmissions - totalResults,
        passRate: totalResults > 0 ? ((passedCount / totalResults) * 100).toFixed(2) : 0,
        averageScore: parseFloat(averageScores?.avgPercentage || 0).toFixed(2),
        highestScore: parseFloat(averageScores?.maxPercentage || 0).toFixed(2),
        lowestScore: parseFloat(averageScores?.minPercentage || 0).toFixed(2),
        standardDeviation: parseFloat(averageScores?.stdDeviation || 0).toFixed(2)
      },
      gradeDistribution: scoreDistribution,
      questionAnalytics: Object.values(questionStats)
    };

    res.json({
      success: true,
      data: analytics
    });

  } catch (error) {
    console.error('Error fetching exam analytics:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching exam analytics',
      error: error.message
    });
  }
});

// Request review for exam result (Students only)
router.post('/result/:resultId/request-review', authenticate, authorize(['student']), async (req, res) => {
  try {
    const resultId = req.params.resultId;
    const { reviewReason } = req.body;

    const result = await ExamResult.findOne({
      where: { 
        id: resultId, 
        studentId: req.user.id,
        isActive: true 
      }
    });

    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'Exam result not found'
      });
    }

    if (result.isReviewRequested) {
      return res.status(400).json({
        success: false,
        message: 'Review has already been requested for this result'
      });
    }

    await result.update({
      isReviewRequested: true,
      reviewComments: reviewReason || 'Review requested by student'
    });

    res.json({
      success: true,
      message: 'Review requested successfully'
    });

  } catch (error) {
    console.error('Error requesting review:', error);
    res.status(500).json({
      success: false,
      message: 'Error requesting review',
      error: error.message
    });
  }
});

module.exports = router;
