const BacklogService = require('../services/backlogService');
const YearEvaluationService = require('../services/yearEvaluationService');
const ExamEligibilityService = require('../services/examEligibilityService');
const { ExamResult, Backlog, StudentYearStatus, ExamPolicy } = require('../models');

class BacklogController {

  // ===== EXAM ELIGIBILITY AND FORMS =====

  /**
   * Get exam eligibility for a student
   */
  static async getExamEligibility(req, res) {
    try {
      const { studentId, semester } = req.params;
      const currentSemester = parseInt(semester);

      // Authorization check
      if (req.user.userType === 'student' && req.user.id != studentId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      const eligibility = await ExamEligibilityService.getExamEligibility(
        parseInt(studentId),
        currentSemester
      );

      res.json({
        success: true,
        data: eligibility
      });

    } catch (error) {
      console.error('Error getting exam eligibility:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching exam eligibility',
        error: error.message
      });
    }
  }

  /**
   * Get comprehensive exam form data
   */
  static async getExamFormData(req, res) {
    try {
      const { studentId, semester } = req.params;

      // Authorization check
      if (req.user.userType === 'student' && req.user.id != studentId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      const formData = await ExamEligibilityService.getExamFormData(
        parseInt(studentId),
        parseInt(semester)
      );

      res.json({
        success: true,
        data: formData
      });

    } catch (error) {
      console.error('Error getting exam form data:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching exam form data',
        error: error.message
      });
    }
  }

  /**
   * Validate exam form selection
   */
  static async validateExamForm(req, res) {
    try {
      const { studentId, semester } = req.params;
      const { selectedSubjects = [], selectedBacklogs = [] } = req.body;

      // Authorization check
      if (req.user.userType === 'student' && req.user.id != studentId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      const validation = await ExamEligibilityService.validateExamForm(
        parseInt(studentId),
        parseInt(semester),
        selectedSubjects,
        selectedBacklogs
      );

      res.json({
        success: true,
        data: validation
      });

    } catch (error) {
      console.error('Error validating exam form:', error);
      res.status(500).json({
        success: false,
        message: 'Error validating exam form',
        error: error.message
      });
    }
  }

  // ===== RESULT PROCESSING =====

  /**
   * Process exam result and handle backlog logic
   */
  static async processExamResult(req, res) {
    try {
      const { resultData, currentSemester } = req.body;

      // Only faculty and admin can process results
      if (!['admin', 'faculty'].includes(req.user.userType)) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      const result = await BacklogService.processExamResult(resultData, currentSemester);

      res.json({
        success: true,
        message: 'Exam result processed successfully',
        data: result
      });

    } catch (error) {
      console.error('Error processing exam result:', error);
      res.status(500).json({
        success: false,
        message: 'Error processing exam result',
        error: error.message
      });
    }
  }

  /**
   * Bulk process exam results
   */
  static async bulkProcessResults(req, res) {
    try {
      const { results, currentSemester } = req.body;

      // Only admin can bulk process
      if (req.user.userType !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Admin access required'
        });
      }

      const processedResults = await BacklogService.bulkProcessResults(results, currentSemester);

      res.json({
        success: true,
        message: `Bulk processing completed: ${processedResults.totalProcessed} processed, ${processedResults.totalErrors} errors`,
        data: processedResults
      });

    } catch (error) {
      console.error('Error bulk processing results:', error);
      res.status(500).json({
        success: false,
        message: 'Error bulk processing results',
        error: error.message
      });
    }
  }

  // ===== BACKLOG MANAGEMENT =====

  /**
   * Get student backlog summary
   */
  static async getStudentBacklogSummary(req, res) {
    try {
      const { studentId } = req.params;

      // Authorization check
      if (req.user.userType === 'student' && req.user.id != studentId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      const backlogSummary = await BacklogService.getStudentBacklogSummary(parseInt(studentId));

      res.json({
        success: true,
        data: backlogSummary
      });

    } catch (error) {
      console.error('Error getting student backlog summary:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching backlog summary',
        error: error.message
      });
    }
  }

  /**
   * Get backlogs approaching deadline
   */
  static async getBacklogsApproachingDeadline(req, res) {
    try {
      const { studentId, currentSemester } = req.params;
      const { warningWindow = 1 } = req.query;

      // Authorization check
      if (req.user.userType === 'student' && req.user.id != studentId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      const approachingBacklogs = await BacklogService.getBacklogsApproachingDeadline(
        parseInt(studentId),
        parseInt(currentSemester),
        parseInt(warningWindow)
      );

      res.json({
        success: true,
        data: approachingBacklogs
      });

    } catch (error) {
      console.error('Error getting approaching deadline backlogs:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching approaching deadline backlogs',
        error: error.message
      });
    }
  }

  /**
   * Check and mark deadline-missed backlogs
   */
  static async checkDeadlineMissedBacklogs(req, res) {
    try {
      const { studentId, currentSemester } = req.params;

      // Only faculty and admin can perform this action
      if (!['admin', 'faculty'].includes(req.user.userType)) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      const deadlineMissedBacklogs = await BacklogService.checkDeadlineMissedBacklogs(
        parseInt(studentId),
        parseInt(currentSemester)
      );

      res.json({
        success: true,
        message: `${deadlineMissedBacklogs.length} backlogs marked as deadline missed`,
        data: deadlineMissedBacklogs
      });

    } catch (error) {
      console.error('Error checking deadline missed backlogs:', error);
      res.status(500).json({
        success: false,
        message: 'Error checking deadline missed backlogs',
        error: error.message
      });
    }
  }

  // ===== YEAR EVALUATION =====

  /**
   * Evaluate year status for a student
   */
  static async evaluateYearStatus(req, res) {
    try {
      const { studentId, academicYear, currentSemester } = req.body;

      // Only admin and faculty can evaluate
      if (!['admin', 'faculty'].includes(req.user.userType)) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      const evaluation = await YearEvaluationService.evaluateYearStatus(
        parseInt(studentId),
        parseInt(academicYear),
        parseInt(currentSemester)
      );

      res.json({
        success: true,
        message: 'Year evaluation completed',
        data: evaluation
      });

    } catch (error) {
      console.error('Error evaluating year status:', error);
      res.status(500).json({
        success: false,
        message: 'Error evaluating year status',
        error: error.message
      });
    }
  }

  /**
   * Bulk evaluate year for multiple students
   */
  static async bulkEvaluateYear(req, res) {
    try {
      const { studentIds, academicYear, currentSemester } = req.body;

      // Only admin can bulk evaluate
      if (req.user.userType !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Admin access required'
        });
      }

      const results = await YearEvaluationService.bulkEvaluateYear(
        studentIds,
        parseInt(academicYear),
        parseInt(currentSemester)
      );

      res.json({
        success: true,
        message: `Bulk evaluation completed: ${results.totalProcessed} processed, ${results.totalErrors} errors`,
        data: results
      });

    } catch (error) {
      console.error('Error bulk evaluating year:', error);
      res.status(500).json({
        success: false,
        message: 'Error bulk evaluating year',
        error: error.message
      });
    }
  }

  /**
   * Get promotion eligibility
   */
  static async getPromotionEligibility(req, res) {
    try {
      const { studentId, academicYear } = req.params;

      // Authorization check
      if (req.user.userType === 'student' && req.user.id != studentId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      const eligibility = await YearEvaluationService.getPromotionEligibility(
        parseInt(studentId),
        parseInt(academicYear)
      );

      res.json({
        success: true,
        data: eligibility
      });

    } catch (error) {
      console.error('Error getting promotion eligibility:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching promotion eligibility',
        error: error.message
      });
    }
  }

  /**
   * Get student progress summary
   */
  static async getStudentProgressSummary(req, res) {
    try {
      const { studentId } = req.params;

      // Authorization check
      if (req.user.userType === 'student' && req.user.id != studentId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      const progressSummary = await YearEvaluationService.getStudentProgressSummary(
        parseInt(studentId)
      );

      res.json({
        success: true,
        data: progressSummary
      });

    } catch (error) {
      console.error('Error getting student progress summary:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching progress summary',
        error: error.message
      });
    }
  }

  /**
   * Simulate year evaluation (what-if analysis)
   */
  static async simulateYearEvaluation(req, res) {
    try {
      const { studentId, academicYear, hypotheticalCredits } = req.body;

      // Authorization check
      if (req.user.userType === 'student' && req.user.id != studentId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      const simulation = await YearEvaluationService.simulateYearEvaluation(
        parseInt(studentId),
        parseInt(academicYear),
        parseInt(hypotheticalCredits)
      );

      res.json({
        success: true,
        data: simulation
      });

    } catch (error) {
      console.error('Error simulating year evaluation:', error);
      res.status(500).json({
        success: false,
        message: 'Error simulating year evaluation',
        error: error.message
      });
    }
  }

  // ===== ADMIN REPORTS =====

  /**
   * Get year-down students report
   */
  static async getYearDownReport(req, res) {
    try {
      const { academicYear, departmentId } = req.query;

      // Only admin and faculty can view reports
      if (!['admin', 'faculty'].includes(req.user.userType)) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      const report = await YearEvaluationService.getYearDownReport(
        academicYear ? parseInt(academicYear) : null,
        departmentId ? parseInt(departmentId) : null
      );

      res.json({
        success: true,
        data: report
      });

    } catch (error) {
      console.error('Error getting year-down report:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching year-down report',
        error: error.message
      });
    }
  }

  /**
   * Get backlog statistics
   */
  static async getBacklogStatistics(req, res) {
    try {
      const { departmentId, universityId } = req.query;

      // Only admin and faculty can view statistics
      if (!['admin', 'faculty'].includes(req.user.userType)) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      const statistics = await BacklogService.getBacklogStatistics(
        departmentId ? parseInt(departmentId) : null,
        universityId ? parseInt(universityId) : null
      );

      res.json({
        success: true,
        data: statistics
      });

    } catch (error) {
      console.error('Error getting backlog statistics:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching backlog statistics',
        error: error.message
      });
    }
  }

  // ===== ADDITIONAL UTILITIES =====

  /**
   * Get exam history for a student
   */
  static async getExamHistory(req, res) {
    try {
      const { studentId } = req.params;
      const { semesterCount = 4 } = req.query;

      // Authorization check
      if (req.user.userType === 'student' && req.user.id != studentId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      const history = await ExamEligibilityService.getExamHistory(
        parseInt(studentId),
        parseInt(semesterCount)
      );

      res.json({
        success: true,
        data: history
      });

    } catch (error) {
      console.error('Error getting exam history:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching exam history',
        error: error.message
      });
    }
  }

  /**
   * Get subject progression for a student
   */
  static async getSubjectProgression(req, res) {
    try {
      const { studentId } = req.params;

      // Authorization check
      if (req.user.userType === 'student' && req.user.id != studentId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      const progression = await ExamEligibilityService.getSubjectProgression(
        parseInt(studentId)
      );

      res.json({
        success: true,
        data: progression
      });

    } catch (error) {
      console.error('Error getting subject progression:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching subject progression',
        error: error.message
      });
    }
  }

  /**
   * Get dashboard data for students
   */
  static async getStudentDashboard(req, res) {
    try {
      const { studentId } = req.params;

      // Authorization check
      if (req.user.userType === 'student' && req.user.id != studentId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      // Get current semester based on student's year
      const student = await require('../models').User.findByPk(studentId);
      const currentSemester = (student.year * 2); // Assuming even semester

      const [backlogSummary, progressSummary, eligibility] = await Promise.all([
        BacklogService.getStudentBacklogSummary(parseInt(studentId)),
        YearEvaluationService.getStudentProgressSummary(parseInt(studentId)),
        ExamEligibilityService.getExamEligibility(parseInt(studentId), currentSemester)
      ]);

      res.json({
        success: true,
        data: {
          backlogSummary,
          progressSummary,
          currentSemesterEligibility: eligibility,
          alerts: this.generateAlerts(backlogSummary, progressSummary, currentSemester)
        }
      });

    } catch (error) {
      console.error('Error getting student dashboard:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching dashboard data',
        error: error.message
      });
    }
  }

  /**
   * Generate alerts for student dashboard
   */
  static generateAlerts(backlogSummary, progressSummary, currentSemester) {
    const alerts = [];

    // Urgent backlog alerts
    if (backlogSummary.backlogs) {
      const urgentBacklogs = backlogSummary.backlogs.filter(backlog => {
        const semestersLeft = backlog.deadlineSemester - currentSemester;
        return backlog.currentStatus === 'open' && semestersLeft <= 1;
      });

      if (urgentBacklogs.length > 0) {
        alerts.push({
          type: 'urgent',
          title: 'Urgent: Backlogs Approaching Deadline',
          message: `You have ${urgentBacklogs.length} backlogs that must be cleared soon to avoid year down.`,
          count: urgentBacklogs.length,
          action: 'View backlogs'
        });
      }
    }

    // Year completion alerts
    if (progressSummary.summary && progressSummary.summary.currentYear) {
      const currentYear = progressSummary.summary.currentYear;
      const completionPercentage = currentYear.getCreditPercentage();
      
      if (completionPercentage < 60) {
        alerts.push({
          type: 'warning',
          title: 'Year Progress Warning',
          message: `You have completed only ${Math.round(completionPercentage)}% of your year credits. Risk of year down.`,
          percentage: completionPercentage,
          action: 'View progress'
        });
      }
    }

    return alerts;
  }
}

module.exports = BacklogController;
