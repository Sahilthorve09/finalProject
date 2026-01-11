const express = require('express');
const router = express.Router();
const backlogController = require('../controllers/backlogController');
const { authenticateToken, authorize } = require('../middleware/security');

// All routes require authentication
router.use(authenticateToken);

// ===== EXAM ELIGIBILITY AND FORMS =====

/**
 * Get exam eligibility for a student in a semester
 * GET /api/backlogs/eligibility/:studentId/:semester
 */
router.get('/eligibility/:studentId/:semester', backlogController.getExamEligibility);

/**
 * Get comprehensive exam form data
 * GET /api/backlogs/form-data/:studentId/:semester
 */
router.get('/form-data/:studentId/:semester', backlogController.getExamFormData);

/**
 * Validate exam form selection
 * POST /api/backlogs/validate-form/:studentId/:semester
 * Body: { selectedSubjects: [1,2,3], selectedBacklogs: [1,2] }
 */
router.post('/validate-form/:studentId/:semester', backlogController.validateExamForm);

// ===== RESULT PROCESSING =====

/**
 * Process exam result and handle backlog logic
 * POST /api/backlogs/process-result
 * Body: { resultData: { studentId, subjectId, examResultId }, currentSemester }
 * Access: Faculty, Admin
 */
router.post('/process-result', authorize('faculty', 'admin'), backlogController.processExamResult);

/**
 * Bulk process exam results
 * POST /api/backlogs/bulk-process-results
 * Body: { results: [...], currentSemester }
 * Access: Admin only
 */
router.post('/bulk-process-results', authorize('admin'), backlogController.bulkProcessResults);

// ===== BACKLOG MANAGEMENT =====

/**
 * Get student backlog summary
 * GET /api/backlogs/student/:studentId/summary
 */
router.get('/student/:studentId/summary', backlogController.getStudentBacklogSummary);

/**
 * Get backlogs approaching deadline
 * GET /api/backlogs/student/:studentId/approaching-deadline/:currentSemester
 * Query: ?warningWindow=1
 */
router.get('/student/:studentId/approaching-deadline/:currentSemester', 
  backlogController.getBacklogsApproachingDeadline);

/**
 * Check and mark deadline-missed backlogs
 * POST /api/backlogs/student/:studentId/check-deadline-missed/:currentSemester
 * Access: Faculty, Admin
 */
router.post('/student/:studentId/check-deadline-missed/:currentSemester', 
  authorize('faculty', 'admin'), backlogController.checkDeadlineMissedBacklogs);

// ===== YEAR EVALUATION =====

/**
 * Evaluate year status for a student
 * POST /api/backlogs/evaluate-year
 * Body: { studentId, academicYear, currentSemester }
 * Access: Faculty, Admin
 */
router.post('/evaluate-year', authorize('faculty', 'admin'), backlogController.evaluateYearStatus);

/**
 * Bulk evaluate year for multiple students
 * POST /api/backlogs/bulk-evaluate-year
 * Body: { studentIds: [1,2,3], academicYear, currentSemester }
 * Access: Admin only
 */
router.post('/bulk-evaluate-year', authorize('admin'), backlogController.bulkEvaluateYear);

/**
 * Get promotion eligibility
 * GET /api/backlogs/student/:studentId/promotion-eligibility/:academicYear
 */
router.get('/student/:studentId/promotion-eligibility/:academicYear', 
  backlogController.getPromotionEligibility);

/**
 * Get student progress summary
 * GET /api/backlogs/student/:studentId/progress
 */
router.get('/student/:studentId/progress', backlogController.getStudentProgressSummary);

/**
 * Simulate year evaluation (what-if analysis)
 * POST /api/backlogs/simulate-year-evaluation
 * Body: { studentId, academicYear, hypotheticalCredits }
 */
router.post('/simulate-year-evaluation', backlogController.simulateYearEvaluation);

// ===== ADMIN REPORTS =====

/**
 * Get year-down students report
 * GET /api/backlogs/reports/year-down
 * Query: ?academicYear=1&departmentId=1
 * Access: Faculty, Admin
 */
router.get('/reports/year-down', authorize('faculty', 'admin'), backlogController.getYearDownReport);

/**
 * Get backlog statistics
 * GET /api/backlogs/statistics
 * Query: ?departmentId=1&universityId=1
 * Access: Faculty, Admin
 */
router.get('/statistics', authorize('faculty', 'admin'), backlogController.getBacklogStatistics);

// ===== ADDITIONAL UTILITIES =====

/**
 * Get exam history for a student
 * GET /api/backlogs/student/:studentId/exam-history
 * Query: ?semesterCount=4
 */
router.get('/student/:studentId/exam-history', backlogController.getExamHistory);

/**
 * Get subject progression for a student
 * GET /api/backlogs/student/:studentId/subject-progression
 */
router.get('/student/:studentId/subject-progression', backlogController.getSubjectProgression);

/**
 * Get comprehensive dashboard data for a student
 * GET /api/backlogs/student/:studentId/dashboard
 */
router.get('/student/:studentId/dashboard', backlogController.getStudentDashboard);

// ===== POLICY MANAGEMENT (Admin) =====

/**
 * Get active exam policy
 * GET /api/backlogs/policy/active
 * Query: ?universityId=1&departmentId=1
 * Access: Faculty, Admin
 */
router.get('/policy/active', authorize('faculty', 'admin'), async (req, res) => {
  try {
    const { universityId, departmentId } = req.query;
    const { ExamPolicy } = require('../models');

    const policy = await ExamPolicy.findActive(
      universityId ? parseInt(universityId) : null,
      departmentId ? parseInt(departmentId) : null
    );

    if (!policy) {
      return res.status(404).json({
        success: false,
        message: 'No active exam policy found'
      });
    }

    res.json({
      success: true,
      data: policy
    });

  } catch (error) {
    console.error('Error fetching active policy:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching exam policy',
      error: error.message
    });
  }
});

/**
 * Update exam policy
 * PUT /api/backlogs/policy/:policyId
 * Body: { policy data }
 * Access: Admin only
 */
router.put('/policy/:policyId', authorize('admin'), async (req, res) => {
  try {
    const { policyId } = req.params;
    const { ExamPolicy } = require('../models');

    const policy = await ExamPolicy.findByPk(policyId);
    if (!policy) {
      return res.status(404).json({
        success: false,
        message: 'Exam policy not found'
      });
    }

    // Validate policy data
    const validationErrors = ExamPolicy.validatePolicy(req.body);
    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Policy validation failed',
        errors: validationErrors
      });
    }

    await policy.update(req.body);

    res.json({
      success: true,
      message: 'Exam policy updated successfully',
      data: policy
    });

  } catch (error) {
    console.error('Error updating policy:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating exam policy',
      error: error.message
    });
  }
});

// ===== QUICK ACCESS ENDPOINTS =====

/**
 * Get current semester eligibility (using student's current year)
 * GET /api/backlogs/student/:studentId/current-eligibility
 */
router.get('/student/:studentId/current-eligibility', async (req, res) => {
  try {
    const { studentId } = req.params;

    // Authorization check
    if (req.user.userType === 'student' && req.user.id != studentId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const { User } = require('../models');
    const student = await User.findByPk(studentId);
    
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // Calculate current semester (assuming we're always in even semester for simplicity)
    const currentSemester = student.year * 2;

    // Forward to existing eligibility endpoint
    req.params.semester = currentSemester;
    return backlogController.getExamEligibility(req, res);

  } catch (error) {
    console.error('Error getting current eligibility:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching current eligibility',
      error: error.message
    });
  }
});

/**
 * Health check for backlog system
 * GET /api/backlogs/health
 */
router.get('/health', async (req, res) => {
  try {
    const { ExamPolicy, Backlog, StudentYearStatus } = require('../models');

    // Check if tables exist and policies are configured
    const [policyCount, backlogCount, yearStatusCount] = await Promise.all([
      ExamPolicy.count(),
      Backlog.count(),
      StudentYearStatus.count()
    ]);

    res.json({
      success: true,
      message: 'Backlog system is healthy',
      data: {
        systemStatus: 'operational',
        policies: policyCount,
        activeBacklogs: backlogCount,
        yearEvaluations: yearStatusCount,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('Backlog system health check failed:', error);
    res.status(500).json({
      success: false,
      message: 'Backlog system health check failed',
      error: error.message
    });
  }
});

module.exports = router;
