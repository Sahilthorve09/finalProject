const { Subject, Backlog, ExamPolicy, User, ExamResult } = require('../models');
const BacklogService = require('./backlogService');

class ExamEligibilityService {

  /**
   * Get complete exam eligibility for a student in a semester
   * @param {number} studentId - Student ID
   * @param {number} currentSemester - Current semester
   */
  static async getExamEligibility(studentId, currentSemester) {
    try {
      // Get student and policy
      const student = await User.findByPk(studentId, {
        attributes: ['id', 'departmentId', 'universityId', 'year']
      });

      if (!student) {
        throw new Error('Student not found');
      }

      const policy = await ExamPolicy.findActive(student.universityId, student.departmentId);
      if (!policy) {
        throw new Error('No active exam policy found');
      }

      // Get regular subjects for current semester
      const regularSubjects = await this.getRegularSubjects(student.departmentId, currentSemester);

      // Get eligible backlogs
      const eligibleBacklogs = await this.getEligibleBacklogs(studentId, currentSemester, policy.maxBacklogAttempts);

      // Calculate fees
      const feeCalculation = this.calculateExamFees(regularSubjects, eligibleBacklogs, policy);

      return {
        success: true,
        studentId,
        currentSemester,
        regularSubjects: regularSubjects.map(subject => ({
          id: subject.id,
          name: subject.name,
          code: subject.code,
          credits: {
            theory: subject.theoryCredits || 0,
            practical: subject.practicalCredits || 0,
            termwork: subject.termworkCredits || 0,
            total: subject.getTotalCredits()
          },
          components: subject.getAvailableComponents(),
          mandatory: true,
          fee: policy.examFeePerSubject
        })),
        eligibleBacklogs: eligibleBacklogs.map(backlog => ({
          id: backlog.id,
          subjectId: backlog.subjectId,
          subjectName: backlog.subject?.name,
          subjectCode: backlog.subject?.code,
          componentsFailed: backlog.componentsFailed,
          creditsAtStake: backlog.creditsLost,
          attempts: backlog.attempts,
          remainingAttempts: backlog.getRemainingAttempts(policy.maxBacklogAttempts),
          deadlineSemester: backlog.deadlineSemester,
          firstFailedSemester: backlog.firstFailedSemester,
          canAttempt: backlog.canAttempt(currentSemester, policy.maxBacklogAttempts),
          fee: policy.backlogFeePerSubject
        })),
        feeCalculation,
        policy: {
          maxBacklogAttempts: policy.maxBacklogAttempts,
          examFeePerSubject: policy.examFeePerSubject,
          backlogFeePerSubject: policy.backlogFeePerSubject
        }
      };

    } catch (error) {
      throw error;
    }
  }

  /**
   * Get regular subjects for a semester
   */
  static async getRegularSubjects(departmentId, semester) {
    return await Subject.findBySemester(semester, departmentId);
  }

  /**
   * Get eligible backlogs for a student
   */
  static async getEligibleBacklogs(studentId, currentSemester, maxAttempts) {
    return await BacklogService.getEligibleBacklogs(studentId, currentSemester, maxAttempts);
  }

  /**
   * Calculate exam fees
   */
  static calculateExamFees(regularSubjects, eligibleBacklogs, policy) {
    const regularFee = regularSubjects.length * policy.examFeePerSubject;
    const backlogFee = eligibleBacklogs.length * policy.backlogFeePerSubject;
    const totalFee = regularFee + backlogFee;

    return {
      regularSubjects: {
        count: regularSubjects.length,
        feePerSubject: policy.examFeePerSubject,
        totalFee: regularFee
      },
      backlogs: {
        count: eligibleBacklogs.length,
        feePerSubject: policy.backlogFeePerSubject,
        totalFee: backlogFee
      },
      grandTotal: totalFee,
      breakdown: {
        regular: regularFee,
        backlog: backlogFee,
        total: totalFee
      }
    };
  }

  /**
   * Validate exam form selection
   */
  static async validateExamForm(studentId, currentSemester, selectedSubjects, selectedBacklogs) {
    const eligibility = await this.getExamEligibility(studentId, currentSemester);
    const errors = [];

    // Validate regular subjects
    const eligibleRegularIds = eligibility.regularSubjects.map(s => s.id);
    for (const subjectId of selectedSubjects) {
      if (!eligibleRegularIds.includes(subjectId)) {
        errors.push(`Subject ID ${subjectId} is not eligible for this semester`);
      }
    }

    // Validate backlog subjects
    const eligibleBacklogIds = eligibility.eligibleBacklogs.map(b => b.id);
    for (const backlogId of selectedBacklogs) {
      if (!eligibleBacklogIds.includes(backlogId)) {
        errors.push(`Backlog ID ${backlogId} is not eligible for attempt`);
      }
    }

    // Calculate fees for selected items
    const selectedRegularSubjects = eligibility.regularSubjects.filter(s => 
      selectedSubjects.includes(s.id)
    );
    const selectedBacklogItems = eligibility.eligibleBacklogs.filter(b => 
      selectedBacklogs.includes(b.id)
    );

    const feeCalculation = this.calculateExamFees(
      selectedRegularSubjects, 
      selectedBacklogItems, 
      eligibility.policy
    );

    return {
      valid: errors.length === 0,
      errors,
      selectedItems: {
        regularSubjects: selectedRegularSubjects,
        backlogs: selectedBacklogItems
      },
      feeCalculation
    };
  }

  /**
   * Get student's exam history
   */
  static async getExamHistory(studentId, semesterCount = 4) {
    const examResults = await ExamResult.findAll({
      where: {
        studentId,
        isActive: true,
        isPublished: true
      },
      include: [{
        model: Subject,
        as: 'subject'
      }],
      order: [['semester', 'DESC'], ['createdAt', 'DESC']],
      limit: semesterCount * 10 // Approximate limit
    });

    const history = {};

    examResults.forEach(result => {
      if (!history[result.semester]) {
        history[result.semester] = [];
      }

      history[result.semester].push({
        subjectId: result.subjectId,
        subjectName: result.subject?.name,
        subjectCode: result.subject?.code,
        totalMarks: result.totalMarks,
        obtainedMarks: result.obtainedMarks,
        percentage: result.percentage,
        grade: result.grade,
        passed: result.passed,
        creditsEarned: result.creditsEarned,
        componentResults: {
          theory: {
            marks: result.theoryMarks,
            passed: result.theoryPass
          },
          practical: {
            marks: result.practicalMarks,
            passed: result.practicalPass
          },
          termwork: {
            marks: result.termworkMarks,
            passed: result.termworkPass
          }
        },
        examDate: result.createdAt
      });
    });

    return history;
  }

  /**
   * Get attendance eligibility
   */
  static async getAttendanceEligibility(studentId, subjectIds, policy) {
    // This would integrate with your attendance system
    // For now, returning a mock structure
    const attendanceEligibility = {};

    for (const subjectId of subjectIds) {
      // Mock attendance data - replace with actual attendance calculation
      attendanceEligibility[subjectId] = {
        theory: {
          percentage: 78.5, // Mock value
          eligible: policy.isAttendanceEligible('theory', 78.5),
          required: policy.minAttendanceTheory
        },
        practical: {
          percentage: 85.0, // Mock value
          eligible: policy.isAttendanceEligible('practical', 85.0),
          required: policy.minAttendancePractical
        }
      };
    }

    return attendanceEligibility;
  }

  /**
   * Get comprehensive exam form data
   */
  static async getExamFormData(studentId, currentSemester) {
    const eligibility = await this.getExamEligibility(studentId, currentSemester);
    const examHistory = await this.getExamHistory(studentId);
    const backlogSummary = await BacklogService.getStudentBacklogSummary(studentId);
    
    // Get all subject IDs for attendance check
    const allSubjectIds = [
      ...eligibility.regularSubjects.map(s => s.id),
      ...eligibility.eligibleBacklogs.map(b => b.subjectId)
    ];

    const attendanceEligibility = await this.getAttendanceEligibility(
      studentId, 
      allSubjectIds, 
      await ExamPolicy.findDefault()
    );

    return {
      eligibility,
      examHistory,
      backlogSummary,
      attendanceEligibility,
      recommendations: this.generateRecommendations(eligibility, backlogSummary)
    };
  }

  /**
   * Generate recommendations for exam form
   */
  static generateRecommendations(eligibility, backlogSummary) {
    const recommendations = [];

    // Urgent backlog recommendations
    const urgentBacklogs = eligibility.eligibleBacklogs.filter(backlog => {
      const semestersUntilDeadline = backlog.deadlineSemester - eligibility.currentSemester;
      return semestersUntilDeadline <= 1;
    });

    if (urgentBacklogs.length > 0) {
      recommendations.push({
        type: 'urgent',
        title: 'Urgent Backlog Clearance',
        message: `${urgentBacklogs.length} backlogs approaching deadline. Prioritize these subjects.`,
        subjects: urgentBacklogs.map(b => ({
          name: b.subjectName,
          code: b.subjectCode,
          deadline: `Semester ${b.deadlineSemester}`
        }))
      });
    }

    // High attempt count recommendations
    const highAttemptBacklogs = eligibility.eligibleBacklogs.filter(backlog => 
      backlog.attempts >= 2
    );

    if (highAttemptBacklogs.length > 0) {
      recommendations.push({
        type: 'warning',
        title: 'Multiple Attempts',
        message: `${highAttemptBacklogs.length} subjects have been attempted multiple times. Consider extra preparation.`,
        subjects: highAttemptBacklogs.map(b => ({
          name: b.subjectName,
          code: b.subjectCode,
          attempts: b.attempts
        }))
      });
    }

    // Credit optimization
    const totalCreditsAtStake = eligibility.eligibleBacklogs.reduce(
      (sum, b) => sum + b.creditsAtStake, 0
    );

    if (totalCreditsAtStake > 0) {
      recommendations.push({
        type: 'info',
        title: 'Credit Recovery',
        message: `You can recover ${totalCreditsAtStake} credits by clearing all eligible backlogs.`
      });
    }

    return recommendations;
  }

  /**
   * Check prerequisites for subjects (if any)
   */
  static async checkPrerequisites(studentId, subjectIds) {
    // This would implement prerequisite checking logic
    // For now, returning a simple structure
    const prerequisiteStatus = {};

    for (const subjectId of subjectIds) {
      prerequisiteStatus[subjectId] = {
        hasPrerequisites: false, // Mock - implement actual logic
        prerequisitesMet: true,
        missingPrerequisites: []
      };
    }

    return prerequisiteStatus;
  }

  /**
   * Get semester-wise subject progression
   */
  static async getSubjectProgression(studentId) {
    const results = await ExamResult.findAll({
      where: {
        studentId,
        isActive: true,
        isPublished: true
      },
      include: [{
        model: Subject,
        as: 'subject'
      }],
      order: [['semester', 'ASC'], ['createdAt', 'ASC']]
    });

    const progression = {};

    // Group by semester
    results.forEach(result => {
      if (!progression[result.semester]) {
        progression[result.semester] = {
          totalSubjects: 0,
          passedSubjects: 0,
          failedSubjects: 0,
          totalCredits: 0,
          earnedCredits: 0,
          subjects: []
        };
      }

      const semesterData = progression[result.semester];
      semesterData.totalSubjects++;
      semesterData.totalCredits += result.subject?.getTotalCredits() || 0;
      semesterData.earnedCredits += result.creditsEarned || 0;

      if (result.passed) {
        semesterData.passedSubjects++;
      } else {
        semesterData.failedSubjects++;
      }

      semesterData.subjects.push({
        id: result.subjectId,
        name: result.subject?.name,
        code: result.subject?.code,
        passed: result.passed,
        creditsEarned: result.creditsEarned,
        totalCredits: result.subject?.getTotalCredits() || 0,
        percentage: result.percentage
      });
    });

    return progression;
  }
}

module.exports = ExamEligibilityService;
