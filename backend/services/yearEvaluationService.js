const { StudentYearStatus, ExamResult, Backlog, ExamPolicy, User, Subject } = require('../models');
const { sequelize } = require('../config/database');
const BacklogService = require('./backlogService');

class YearEvaluationService {

  /**
   * Evaluate year-end status for a student
   * @param {number} studentId - Student ID
   * @param {number} academicYear - Academic year (1-4)
   * @param {number} currentSemester - Current semester
   */
  static async evaluateYearStatus(studentId, academicYear, currentSemester) {
    const transaction = await sequelize.transaction();

    try {
      // Get student and policy
      const student = await User.findByPk(studentId, {
        attributes: ['departmentId', 'universityId']
      });

      if (!student) {
        throw new Error('Student not found');
      }

      const policy = await ExamPolicy.findActive(student.universityId, student.departmentId);
      if (!policy) {
        throw new Error('No active exam policy found');
      }

      // Calculate semester range for this academic year
      const semStart = (academicYear - 1) * 2 + 1;
      const semEnd = academicYear * 2;

      // Only evaluate if we're at the end of the academic year (even semester)
      if (currentSemester !== semEnd) {
        throw new Error(`Year evaluation can only be done at end of semester ${semEnd}`);
      }

      // Get credit data
      const creditData = await this.calculateYearCredits(studentId, semStart, semEnd);
      
      // Get backlog data
      const backlogData = await this.getYearBacklogStatus(studentId, currentSemester);

      // Determine year-down status
      const yearDownEvaluation = await this.evaluateYearDownConditions(
        creditData,
        backlogData,
        academicYear,
        policy
      );

      // Create or update year status
      const yearStatusData = {
        studentId,
        academicYear,
        semStart,
        semEnd,
        targetCredits: policy.getYearCredits(academicYear),
        earnedCredits: creditData.totalEarned,
        backlogOpenCount: backlogData.openCount,
        yearDown: yearDownEvaluation.yearDown,
        yearDownReason: yearDownEvaluation.reasons.join(', '),
        promotionEligible: !yearDownEvaluation.yearDown,
        creditBreakdown: creditData.breakdown,
        backlogDetails: backlogData.details,
        evaluatedAt: new Date()
      };

      const yearStatus = await StudentYearStatus.createOrUpdate(yearStatusData);

      // Mark deadline-missed backlogs
      await BacklogService.checkDeadlineMissedBacklogs(studentId, currentSemester);

      await transaction.commit();

      return {
        success: true,
        yearStatus,
        evaluation: yearDownEvaluation,
        creditData,
        backlogData
      };

    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  /**
   * Calculate credits earned in an academic year
   */
  static async calculateYearCredits(studentId, semStart, semEnd) {
    const examResults = await ExamResult.findAll({
      where: {
        studentId,
        semester: {
          [sequelize.Sequelize.Op.between]: [semStart, semEnd]
        },
        isActive: true,
        isPublished: true
      },
      include: [{
        model: Subject,
        as: 'subject'
      }]
    });

    const breakdown = {
      [semStart]: { subjects: [], credits: 0 },
      [semEnd]: { subjects: [], credits: 0 }
    };

    let totalEarned = 0;

    for (const result of examResults) {
      const semester = result.semester;
      const credits = result.creditsEarned || 0;
      
      breakdown[semester].subjects.push({
        subjectId: result.subjectId,
        subjectName: result.subject?.name,
        subjectCode: result.subject?.code,
        creditsEarned: credits,
        totalCredits: result.subject?.getTotalCredits() || 0,
        passedComponents: result.getPassedComponents(),
        failedComponents: result.getFailedComponents()
      });

      breakdown[semester].credits += credits;
      totalEarned += credits;
    }

    return {
      totalEarned,
      semStart: breakdown[semStart].credits,
      semEnd: breakdown[semEnd].credits,
      breakdown
    };
  }

  /**
   * Get backlog status for year evaluation
   */
  static async getYearBacklogStatus(studentId, currentSemester) {
    const openBacklogs = await Backlog.findAll({
      where: {
        studentId,
        currentStatus: 'open'
      },
      include: [{
        model: Subject,
        as: 'subject'
      }]
    });

    const deadlineMissedBacklogs = openBacklogs.filter(backlog => 
      backlog.isDeadlineMissed(currentSemester)
    );

    const details = openBacklogs.map(backlog => ({
      subjectId: backlog.subjectId,
      subjectName: backlog.subject?.name,
      subjectCode: backlog.subject?.code,
      componentsFailed: backlog.componentsFailed,
      creditsAtStake: backlog.creditsLost,
      attempts: backlog.attempts,
      deadlineSemester: backlog.deadlineSemester,
      isDeadlineMissed: backlog.isDeadlineMissed(currentSemester)
    }));

    return {
      openCount: openBacklogs.length,
      deadlineMissedCount: deadlineMissedBacklogs.length,
      totalCreditsAtStake: openBacklogs.reduce((sum, b) => sum + b.creditsLost, 0),
      details
    };
  }

  /**
   * Evaluate year-down conditions
   */
  static async evaluateYearDownConditions(creditData, backlogData, academicYear, policy) {
    const reasons = [];
    let yearDown = false;

    const targetCredits = policy.getYearCredits(academicYear);
    const earnedCredits = creditData.totalEarned;
    
    // Check credit shortfall
    const creditPercentage = targetCredits > 0 ? (earnedCredits / targetCredits) * 100 : 0;
    if (creditPercentage < policy.yearDownThreshold) {
      yearDown = true;
      reasons.push('credit_shortfall');
    }

    // Check deadline-missed backlogs
    if (backlogData.deadlineMissedCount > 0) {
      yearDown = true;
      reasons.push('deadline_missed');
    }

    return {
      yearDown,
      reasons,
      creditPercentage,
      creditDeficit: Math.max(0, targetCredits - earnedCredits),
      analysis: {
        targetCredits,
        earnedCredits,
        creditPercentage: Math.round(creditPercentage * 100) / 100,
        backlogImpact: backlogData.deadlineMissedCount > 0,
        passThreshold: policy.yearDownThreshold
      }
    };
  }

  /**
   * Bulk evaluate multiple students for a year
   */
  static async bulkEvaluateYear(studentIds, academicYear, currentSemester) {
    const results = [];
    const errors = [];

    for (const studentId of studentIds) {
      try {
        const result = await this.evaluateYearStatus(studentId, academicYear, currentSemester);
        results.push({
          studentId,
          ...result
        });
      } catch (error) {
        errors.push({
          studentId,
          error: error.message
        });
      }
    }

    return {
      processed: results,
      errors,
      totalProcessed: results.length,
      totalErrors: errors.length
    };
  }

  /**
   * Get promotion eligibility for next year
   */
  static async getPromotionEligibility(studentId, currentAcademicYear) {
    const currentYearStatus = await StudentYearStatus.findByYear(studentId, currentAcademicYear);
    
    if (!currentYearStatus) {
      return {
        eligible: false,
        reason: 'Current year status not found or not evaluated'
      };
    }

    if (currentYearStatus.yearDown) {
      return {
        eligible: false,
        reason: `Year down due to: ${currentYearStatus.yearDownReason}`,
        yearStatus: currentYearStatus
      };
    }

    // Check for open backlogs
    const openBacklogs = await Backlog.findAll({
      where: {
        studentId,
        currentStatus: 'open'
      }
    });

    const allowPromotionWithBacklog = true; // This could be policy-based

    if (openBacklogs.length > 0 && !allowPromotionWithBacklog) {
      return {
        eligible: false,
        reason: 'Open backlogs pending',
        openBacklogs: openBacklogs.length
      };
    }

    return {
      eligible: true,
      reason: 'All conditions met for promotion',
      yearStatus: currentYearStatus,
      withBacklogs: openBacklogs.length > 0,
      backlogCount: openBacklogs.length
    };
  }

  /**
   * Get year-down students report
   */
  static async getYearDownReport(academicYear = null, departmentId = null) {
    const where = { yearDown: true };
    if (academicYear) {
      where.academicYear = academicYear;
    }

    const include = [{
      model: User,
      as: 'student',
      attributes: ['id', 'firstName', 'lastName', 'email', 'rollNumber', 'studentId'],
      where: departmentId ? { departmentId } : {}
    }];

    const yearDownStudents = await StudentYearStatus.findAll({
      where,
      include,
      order: [['academicYear', 'DESC'], ['createdAt', 'DESC']]
    });

    const summary = {
      total: yearDownStudents.length,
      byYear: {},
      byReason: {
        credit_shortfall: 0,
        deadline_missed: 0,
        both: 0
      }
    };

    yearDownStudents.forEach(status => {
      // Group by academic year
      if (!summary.byYear[status.academicYear]) {
        summary.byYear[status.academicYear] = 0;
      }
      summary.byYear[status.academicYear]++;

      // Group by reason
      const reasons = status.yearDownReason?.split(', ') || [];
      if (reasons.includes('credit_shortfall') && reasons.includes('deadline_missed')) {
        summary.byReason.both++;
      } else if (reasons.includes('credit_shortfall')) {
        summary.byReason.credit_shortfall++;
      } else if (reasons.includes('deadline_missed')) {
        summary.byReason.deadline_missed++;
      }
    });

    return {
      summary,
      students: yearDownStudents.map(status => ({
        id: status.id,
        student: status.student,
        academicYear: status.academicYear,
        targetCredits: status.targetCredits,
        earnedCredits: status.earnedCredits,
        creditDeficit: status.getCreditDeficit(),
        creditPercentage: Math.round(status.getCreditPercentage() * 100) / 100,
        backlogCount: status.backlogOpenCount,
        yearDownReason: status.yearDownReason,
        evaluatedAt: status.evaluatedAt
      }))
    };
  }

  /**
   * Get academic progress summary for a student
   */
  static async getStudentProgressSummary(studentId) {
    const progressData = await StudentYearStatus.getProgressSummary(studentId);
    const currentBacklogs = await BacklogService.getStudentBacklogSummary(studentId);
    
    return {
      ...progressData,
      currentBacklogs: currentBacklogs.summary,
      backlogDetails: currentBacklogs.backlogs
    };
  }

  /**
   * Simulate year evaluation (what-if analysis)
   */
  static async simulateYearEvaluation(studentId, academicYear, hypotheticalCredits) {
    const student = await User.findByPk(studentId, {
      attributes: ['departmentId', 'universityId']
    });

    const policy = await ExamPolicy.findActive(student.universityId, student.departmentId);
    const backlogData = await this.getYearBacklogStatus(studentId, academicYear * 2);

    const mockCreditData = {
      totalEarned: hypotheticalCredits,
      breakdown: {}
    };

    const evaluation = await this.evaluateYearDownConditions(
      mockCreditData,
      backlogData,
      academicYear,
      policy
    );

    return {
      simulation: true,
      hypotheticalCredits,
      evaluation,
      backlogData,
      recommendation: this.generateRecommendations(evaluation, backlogData, policy)
    };
  }

  /**
   * Generate recommendations for improvement
   */
  static generateRecommendations(evaluation, backlogData, policy) {
    const recommendations = [];

    if (evaluation.yearDown) {
      if (evaluation.reasons.includes('credit_shortfall')) {
        const deficit = evaluation.creditDeficit;
        recommendations.push({
          type: 'credit_improvement',
          message: `Focus on clearing ${deficit} credits to avoid year down`,
          priority: 'high',
          action: 'Clear pending subjects or backlogs'
        });
      }

      if (evaluation.reasons.includes('deadline_missed')) {
        recommendations.push({
          type: 'backlog_clearance',
          message: `Clear ${backlogData.deadlineMissedCount} deadline-missed backlogs`,
          priority: 'critical',
          action: 'Take immediate remedial action'
        });
      }
    }

    if (backlogData.openCount > 0) {
      recommendations.push({
        type: 'backlog_management',
        message: `${backlogData.openCount} open backlogs need attention`,
        priority: 'medium',
        action: 'Plan for next semester attempts'
      });
    }

    return recommendations;
  }
}

module.exports = YearEvaluationService;
