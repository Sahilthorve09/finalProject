const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const { Exam, Question, ExamSession, ExamResult, User } = require('../models');
const { Op } = require('sequelize');

// Get active session for a student/exam (Students only)
router.get('/active/:examId', authenticate, authorize('student'), async (req, res) => {
  try {
    const examId = req.params.examId;
    const studentId = req.user.id;
    const activeSession = await ExamSession.findOne({
      where: { examId, studentId, status: 'in-progress', isActive: true },
      attributes: ['id','examId','studentId','status','startedAt']
    });
    if (!activeSession) return res.status(404).json({ success:false, message:'No active session' });
    res.json({ success:true, data:{ sessionId: activeSession.id } });
  } catch (e) {
    console.error('Error fetching active session:', e);
    res.status(500).json({ success:false, message:'Server error' });
  }
});

// Start exam session (Students only)
router.post('/:examId/start', authenticate, authorize('student'), async (req, res) => {
  try {
    const examId = req.params.examId;
    const studentId = req.user.id;
    const { browserFingerprint } = req.body;

    // Get exam details
    const exam = await Exam.findByPk(examId, {
      include: [
        {
          model: Question,
          as: 'questions',
          where: { isActive: true },
          required: false,
          order: [['orderIndex', 'ASC']]
        }
      ]
    });

    if (!exam || !exam.isActive || !exam.isPublished) {
      return res.status(404).json({
        success: false,
        message: 'Exam not found or not published'
      });
    }

    // Check if exam is for student's department/year
    if (exam.department !== req.user.department || exam.year !== req.user.year) {
      return res.status(403).json({
        success: false,
        message: 'This exam is not for your department/year'
      });
    }

    // Check if exam time window is valid
    const now = new Date();
    if (now < new Date(exam.startTime)) {
      return res.status(400).json({
        success: false,
        message: 'Exam has not started yet',
        startTime: exam.startTime
      });
    }

    if (now > new Date(exam.endTime) && !exam.allowLateSubmission) {
      return res.status(400).json({
        success: false,
        message: 'Exam time has ended'
      });
    }

    // Check existing attempts
    const existingSessions = await ExamSession.count({
      where: { examId, studentId, isActive: true }
    });

    if (existingSessions >= exam.maxAttempts) {
      return res.status(400).json({
        success: false,
        message: `Maximum ${exam.maxAttempts} attempts allowed`
      });
    }

    // Check if student has an active session
    const activeSession = await ExamSession.findOne({
      where: { 
        examId, 
        studentId, 
        status: 'in-progress',
        isActive: true 
      }
    });

    if (activeSession) {
      return res.status(400).json({
        success: false,
        message: 'You already have an active exam session',
        sessionId: activeSession.id
      });
    }

    // Create new exam session
    const session = await ExamSession.create({
      examId,
      studentId,
      attemptNumber: existingSessions + 1,
      startedAt: now,
      status: 'in-progress',
      ipAddress: req.ip,
      userAgent: req.get('User-Agent'),
      browserFingerprint: browserFingerprint || null,
      responses: {},
      tabSwitches: 0,
      warnings: 0,
      suspiciousActivity: []
    });

    // Prepare questions for student (hide answers)
    let questions = exam.questions || [];
    
    // Shuffle questions if required
    if (exam.shuffleQuestions && questions.length > 0) {
      questions = questions.sort(() => Math.random() - 0.5);
    }

    // Shuffle options if required and hide correct answers
    questions = questions.map((q, index) => {
      const question = q.toJSON();
      delete question.correctAnswer;
      delete question.explanation;
      
      // Assign new order if shuffled
      question.displayOrder = index + 1;
      
      // Shuffle options if required
      if (exam.shuffleOptions && question.options && Array.isArray(question.options)) {
        question.options = question.options.sort(() => Math.random() - 0.5);
      }
      
      return question;
    });

    res.status(201).json({
      success: true,
      message: 'Exam session started successfully',
      data: {
        sessionId: session.id,
        exam: {
          id: exam.id,
          title: exam.title,
          description: exam.description,
          duration: exam.duration,
          totalMarks: exam.totalMarks,
          instructions: exam.instructions,
          allowReviewAfterSubmission: exam.allowReviewAfterSubmission
        },
        questions: questions,
        startTime: session.startedAt,
        timeRemaining: exam.duration * 60 // in seconds
      }
    });

  } catch (error) {
    console.error('Error starting exam session:', error);
    res.status(500).json({
      success: false,
      message: 'Error starting exam session',
      error: error.message
    });
  }
});

// Save answer (Students only)
router.patch('/:sessionId/answer', authenticate, authorize('student'), async (req, res) => {
  try {
    const sessionId = req.params.sessionId;
    const { questionId, answer } = req.body;

    // Get session
    const session = await ExamSession.findOne({
      where: { 
        id: sessionId, 
        studentId: req.user.id,
        status: 'in-progress',
        isActive: true 
      },
      include: [
        {
          model: Exam,
          as: 'exam'
        }
      ]
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Active exam session not found'
      });
    }

    // Check if exam time is still valid
    const now = new Date();
    const examEndTime = new Date(session.exam.endTime);
    const sessionStartTime = new Date(session.startedAt);
    const maxAllowedTime = new Date(sessionStartTime.getTime() + (session.exam.duration * 60 * 1000));

    if (now > examEndTime || now > maxAllowedTime) {
      // Auto-submit the exam
      await session.update({
        status: 'auto-submitted',
        submittedAt: now,
        timeSpent: Math.floor((now - sessionStartTime) / (1000 * 60))
      });

      return res.status(400).json({
        success: false,
        message: 'Exam time has expired. Your exam has been auto-submitted.'
      });
    }

    // Update response
    const responses = session.responses || {};
    responses[questionId] = {
      answer: answer,
      timestamp: now.toISOString()
    };

    await session.update({ responses });

    res.json({
      success: true,
      message: 'Answer saved successfully'
    });

  } catch (error) {
    console.error('Error saving answer:', error);
    res.status(500).json({
      success: false,
      message: 'Error saving answer',
      error: error.message
    });
  }
});

// Submit exam (Students only)
router.post('/:sessionId/submit', authenticate, authorize('student'), async (req, res) => {
  try {
    const sessionId = req.params.sessionId;

    // Get session with exam
    const session = await ExamSession.findOne({
      where: { 
        id: sessionId, 
        studentId: req.user.id,
        status: 'in-progress',
        isActive: true 
      },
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
        }
      ]
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Active exam session not found'
      });
    }

    const now = new Date();
    const startTime = new Date(session.startedAt);
    const timeSpent = Math.floor((now - startTime) / (1000 * 60)); // in minutes

    // Check if late submission
    const examEndTime = new Date(session.exam.endTime);
    const isLateSubmission = now > examEndTime;
    let penaltyApplied = 0;

    if (isLateSubmission && session.exam.allowLateSubmission) {
      penaltyApplied = session.exam.lateSubmissionPenalty;
    }

    // Update session
    await session.update({
      status: 'submitted',
      submittedAt: now,
      timeSpent: timeSpent,
      isLateSubmission: isLateSubmission,
      penaltyApplied: penaltyApplied
    });

    // Auto-grade the exam
    await autoGradeExam(session);

    res.json({
      success: true,
      message: 'Exam submitted successfully',
      data: {
        submittedAt: now,
        timeSpent: timeSpent,
        isLateSubmission: isLateSubmission,
        penaltyApplied: penaltyApplied,
        showResultsImmediately: session.exam.showResultsImmediately
      }
    });

  } catch (error) {
    console.error('Error submitting exam:', error);
    res.status(500).json({
      success: false,
      message: 'Error submitting exam',
      error: error.message
    });
  }
});

// Get exam session status (Students only)
router.get('/:sessionId/status', authenticate, authorize('student'), async (req, res) => {
  try {
    const sessionId = req.params.sessionId;

    const session = await ExamSession.findOne({
      where: { 
        id: sessionId, 
        studentId: req.user.id,
        isActive: true 
      },
      include: [
        {
          model: Exam,
          as: 'exam',
          attributes: ['id', 'title', 'duration', 'endTime', 'showResultsImmediately', 'allowReviewAfterSubmission']
        }
      ]
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Exam session not found'
      });
    }

    const now = new Date();
    const startTime = new Date(session.startedAt);
    const examDuration = session.exam.duration * 60 * 1000; // in milliseconds
    const timeSpent = now - startTime;
    const timeRemaining = Math.max(0, examDuration - timeSpent) / 1000; // in seconds

    res.json({
      success: true,
      data: {
        sessionId: session.id,
        status: session.status,
        startedAt: session.startedAt,
        submittedAt: session.submittedAt,
        timeSpent: Math.floor(timeSpent / (1000 * 60)), // in minutes
        timeRemaining: session.status === 'in-progress' ? Math.floor(timeRemaining) : null,
        tabSwitches: session.tabSwitches,
        warnings: session.warnings,
        exam: session.exam
      }
    });

  } catch (error) {
    console.error('Error fetching session status:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching session status',
      error: error.message
    });
  }
});

// Log suspicious activity (Students only)
router.post('/:sessionId/log-activity', authenticate, authorize('student'), async (req, res) => {
  try {
    const sessionId = req.params.sessionId;
    const { activityType, details } = req.body;

    const session = await ExamSession.findOne({
      where: { 
        id: sessionId, 
        studentId: req.user.id,
        status: 'in-progress',
        isActive: true 
      }
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Active exam session not found'
      });
    }

    const activity = {
      type: activityType,
      timestamp: new Date().toISOString(),
      details: details
    };

    const suspiciousActivity = session.suspiciousActivity || [];
    suspiciousActivity.push(activity);

    let updateData = { suspiciousActivity };

    // Update counters
    if (activityType === 'tab_switch') {
      updateData.tabSwitches = (session.tabSwitches || 0) + 1;
    }

    if (activityType === 'warning') {
      updateData.warnings = (session.warnings || 0) + 1;
    }

    await session.update(updateData);

    res.json({
      success: true,
      message: 'Activity logged successfully'
    });

  } catch (error) {
    console.error('Error logging activity:', error);
    res.status(500).json({
      success: false,
      message: 'Error logging activity',
      error: error.message
    });
  }
});

// Get student exam results
router.get('/results/:examId', authenticate, authorize('student'), async (req, res) => {
  try {
    const examId = req.params.examId;
    const studentId = req.user.id;

    const result = await ExamResult.findOne({
      where: { 
        examId: examId, 
        studentId: studentId,
        isActive: true 
      },
      include: [
        {
          model: Exam,
          as: 'exam',
          attributes: ['id', 'title', 'totalMarks', 'passingMarks', 'showResultsImmediately', 'allowReviewAfterSubmission']
        },
        {
          model: ExamSession,
          as: 'session',
          attributes: ['id', 'attemptNumber', 'startedAt', 'submittedAt', 'timeSpent', 'status']
        }
      ]
    });

    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'Result not found'
      });
    }

    // Check if results should be shown
    if (!result.isPublished && !result.exam.showResultsImmediately) {
      return res.status(403).json({
        success: false,
        message: 'Results are not yet published'
      });
    }

    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('Error fetching exam result:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching exam result',
      error: error.message
    });
  }
});

// Auto-grade exam function
async function autoGradeExam(session) {
  try {
    const exam = session.exam;
    const questions = exam.questions;
    const responses = session.responses || {};

    let autoGradedMarks = 0;
    let needsManualGrading = false;
    const questionWiseMarks = {};

    // Grade each question
    for (const question of questions) {
      const response = responses[question.id];
      let marks = 0;

      if (response && response.answer) {
        if (question.questionType === 'multiple-choice' || question.questionType === 'true-false') {
          // Auto-gradeable questions
          if (response.answer === question.correctAnswer) {
            marks = question.marks;
          }
        } else {
          // Questions that need manual grading
          needsManualGrading = true;
        }
      }

      questionWiseMarks[question.id] = marks;
      autoGradedMarks += marks;
    }

    // Calculate percentage and grade (use actual sum of question marks)
    const totalMarks = Array.isArray(questions) && questions.length
      ? questions.reduce((sum, q) => sum + (q.marks || 0), 0)
      : (exam.totalMarks || 0);
    let finalMarks = autoGradedMarks;

    // Apply penalty if late submission
    if (session.penaltyApplied > 0) {
      finalMarks = finalMarks * ((100 - session.penaltyApplied) / 100);
    }

    const percentage = totalMarks > 0 ? (finalMarks / totalMarks) * 100 : 0;
    const passed = percentage >= ((exam.passingMarks / totalMarks) * 100);

    // Determine grade
    let grade = 'F';
    if (percentage >= 90) grade = 'A+';
    else if (percentage >= 80) grade = 'A';
    else if (percentage >= 70) grade = 'B+';
    else if (percentage >= 60) grade = 'B';
    else if (percentage >= 50) grade = 'C+';
    else if (percentage >= 40) grade = 'C';

    // Update session
    await session.update({
      autoGraded: !needsManualGrading,
      needsManualGrading: needsManualGrading
    });

    // Create or update result
    await ExamResult.create({
      examSessionId: session.id,
      examId: exam.id,
      studentId: session.studentId,
      totalMarks: totalMarks,
      obtainedMarks: finalMarks,
      percentage: percentage,
      grade: grade,
      passed: passed,
      questionWiseMarks: questionWiseMarks,
      autoGradedMarks: autoGradedMarks,
      penaltyMarks: autoGradedMarks - finalMarks,
      isPublished: exam.showResultsImmediately && !needsManualGrading,
      gradedAt: needsManualGrading ? null : new Date()
    });

    console.log(`Auto-graded exam for session ${session.id}: ${finalMarks}/${totalMarks} (${percentage.toFixed(2)}%)`);

  } catch (error) {
    console.error('Error auto-grading exam:', error);
    throw error;
  }
}

module.exports = router;
