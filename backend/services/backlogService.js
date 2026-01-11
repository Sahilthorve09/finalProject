const { Backlog, Subject, ExamResult, ExamPolicy, User } = require('../models');
const { sequelize } = require('../config/database');

class BacklogService {
  
  /**
   * Process exam result and handle backlog creation/updates
   * @param {Object} resultData - Exam result data with component marks and pass status
   * @param {number} currentSemester - Current semester
   */
  static async processExamResult(resultData, currentSemester) {
    const transaction = await sequelize.transaction();
    
    try {
      const { studentId, subjectId, examResultId } = resultData;
      
      // Get subject and policy
      const subject = await Subject.findByPk(subjectId);
      if (!subject) {
        throw new Error('Subject not found');
      }

      const examResult = await ExamResult.findByPk(examResultId, {
        include: [{
          model: User,
          as: 'student',
          attributes: ['departmentId', 'universityId']
        }]
      });

      if (!examResult) {
        throw new Error('Exam result not found');
      }

      const policy = await ExamPolicy.findActive(
        examResult.student?.universityId,
        examResult.student?.departmentId
      );

      if (!policy) {
        throw new Error('No active exam policy found');
      }

      // Calculate component results
      const componentResults = this.calculateComponentResults(examResult, subject, policy);
      
      // Update exam result with calculated values
      await examResult.update({
        theoryPass: componentResults.theory.passed,
        practicalPass: componentResults.practical.passed,
        termworkPass: componentResults.termwork.passed,
        creditsEarned: componentResults.totalCreditsEarned,
        semester: currentSemester,
        academicYear: Math.ceil(currentSemester / 2)
      }, { transaction });

      // Handle backlog logic
      const backlogResult = await this.handleBacklogForResult(
        studentId, 
        subject, 
        componentResults, 
        currentSemester, 
        policy, 
        transaction
      );

      await transaction.commit();
      
      return {
        success: true,
        componentResults,
        backlogResult,
        creditsEarned: componentResults.totalCreditsEarned
      };

    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  /**
   * Calculate component pass/fail status and credits
   */
  static calculateComponentResults(examResult, subject, policy) {
    const results = {
      theory: { attempted: false, passed: null, credits: 0 },
      practical: { attempted: false, passed: null, credits: 0 },
      termwork: { attempted: false, passed: null, credits: 0 },
      totalCreditsEarned: 0,
      failedComponents: [],
      passedComponents: []
    };

    // Theory component
    if (subject.hasComponent('theory') && examResult.theoryMarks !== null) {
      results.theory.attempted = true;
      results.theory.passed = policy.isPassingGrade('theory', examResult.theoryMarks);
      if (results.theory.passed) {
        results.theory.credits = subject.getComponentCredits('theory');
        results.passedComponents.push('theory');
      } else {
        results.failedComponents.push('theory');
      }
    }

    // Practical component
    if (subject.hasComponent('practical') && examResult.practicalMarks !== null) {
      results.practical.attempted = true;
      results.practical.passed = policy.isPassingGrade('practical', examResult.practicalMarks);
      if (results.practical.passed) {
        results.practical.credits = subject.getComponentCredits('practical');
        results.passedComponents.push('practical');
      } else {
        results.failedComponents.push('practical');
      }
    }

    // Termwork component
    if (subject.hasComponent('termwork') && examResult.termworkMarks !== null) {
      results.termwork.attempted = true;
      results.termwork.passed = policy.isPassingGrade('termwork', examResult.termworkMarks);
      if (results.termwork.passed) {
        results.termwork.credits = subject.getComponentCredits('termwork');
        results.passedComponents.push('termwork');
      } else {
        results.failedComponents.push('termwork');
      }
    }

    results.totalCreditsEarned = results.theory.credits + results.practical.credits + results.termwork.credits;
    
    return results;
  }

  /**
   * Handle backlog creation, updates, or clearance
   */
  static async handleBacklogForResult(studentId, subject, componentResults, currentSemester, policy, transaction) {
    // Check for existing open backlog
    const existingBacklog = await Backlog.findOne({
      where: {
        studentId,
        subjectId: subject.id,
        currentStatus: 'open'
      },
      transaction
    });

    if (componentResults.failedComponents.length > 0) {
      // Student failed some components
      const creditsLost = subject.calculateCreditsLostForComponents(componentResults.failedComponents);
      const deadlineSemester = policy.getDeadlineSemester(subject.semester || currentSemester);

      if (existingBacklog) {
        // Update existing backlog
        await existingBacklog.update({
          componentsFailed: componentResults.failedComponents,
          creditsLost: creditsLost,
          attempts: existingBacklog.attempts + 1,
          lastAttemptSemester: currentSemester
        }, { transaction });

        return {
          action: 'updated',
          backlog: existingBacklog,
          attempt: existingBacklog.attempts
        };

      } else {
        // Create new backlog
        const newBacklog = await Backlog.create({
          studentId,
          subjectId: subject.id,
          componentsFailed: componentResults.failedComponents,
          creditsLost: creditsLost,
          firstFailedSemester: subject.semester || currentSemester,
          deadlineSemester: deadlineSemester,
          attempts: 1,
          lastAttemptSemester: currentSemester,
          currentStatus: 'open'
        }, { transaction });

        return {
          action: 'created',
          backlog: newBacklog,
          attempt: 1
        };
      }

    } else if (existingBacklog && componentResults.failedComponents.length === 0) {
      // Student passed all components, clear backlog
      await existingBacklog.markCleared();

      return {
        action: 'cleared',
        backlog: existingBacklog
      };

    } else {
      // No failures, no existing backlog
      return {
        action: 'none',
        message: 'Student passed all components'
      };
    }
  }

  /**
   * Get eligible backlogs for a student in a semester
   */
  static async getEligibleBacklogs(studentId, currentSemester, maxAttempts = 3) {
    const backlogs = await Backlog.findAll({
      where: {
        studentId,
        currentStatus: 'open'
      },
      include: [{
        model: Subject,
        as: 'subject'
      }]
    });

    return backlogs.filter(backlog => {
      return backlog.canAttempt(currentSemester, maxAttempts);
    });
  }

  /**
   * Check and mark deadline-missed backlogs
   */
  static async checkDeadlineMissedBacklogs(studentId, currentSemester) {
    const transaction = await sequelize.transaction();
    
    try {
      const backlogs = await Backlog.findAll({
        where: {
          studentId,
          currentStatus: 'open'
        },
        transaction
      });

      const deadlineMissedBacklogs = [];

      for (const backlog of backlogs) {
        if (backlog.isDeadlineMissed(currentSemester)) {
          await backlog.markDeadlineMissed();
          deadlineMissedBacklogs.push(backlog);
        }
      }

      await transaction.commit();
      return deadlineMissedBacklogs;

    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  /**
   * Get backlog summary for a student
   */
  static async getStudentBacklogSummary(studentId) {
    return await Backlog.getBacklogSummary(studentId);
  }

  /**
   * Get backlogs approaching deadline
   */
  static async getBacklogsApproachingDeadline(studentId, currentSemester, warningWindow = 1) {
    const backlogs = await Backlog.findAll({
      where: {
        studentId,
        currentStatus: 'open'
      },
      include: [{
        model: Subject,
        as: 'subject'
      }]
    });

    return backlogs.filter(backlog => {
      const semestersUntilDeadline = backlog.deadlineSemester - currentSemester;
      return semestersUntilDeadline <= warningWindow && semestersUntilDeadline >= 0;
    });
  }

  /**
   * Calculate backlog statistics for admin dashboard
   */
  static async getBacklogStatistics(departmentId = null, universityId = null) {
    const whereClause = {};
    if (departmentId) whereClause.departmentId = departmentId;
    if (universityId) whereClause.universityId = universityId;

    const totalBacklogs = await Backlog.count({
      where: { currentStatus: 'open' },
      include: [{
        model: Subject,
        as: 'subject',
        where: whereClause
      }]
    });

    const clearedBacklogs = await Backlog.count({
      where: { currentStatus: 'cleared' },
      include: [{
        model: Subject,
        as: 'subject', 
        where: whereClause
      }]
    });

    const deadlineMissedBacklogs = await Backlog.count({
      where: { currentStatus: 'deadline_missed' },
      include: [{
        model: Subject,
        as: 'subject',
        where: whereClause
      }]
    });

    // Subject-wise backlog count
    const subjectWiseBacklogs = await Backlog.findAll({
      where: { currentStatus: 'open' },
      include: [{
        model: Subject,
        as: 'subject',
        where: whereClause
      }],
      attributes: [
        [sequelize.fn('COUNT', sequelize.col('Backlog.id')), 'count']
      ],
      group: ['subject.id', 'subject.name'],
      order: [[sequelize.fn('COUNT', sequelize.col('Backlog.id')), 'DESC']]
    });

    return {
      total: totalBacklogs,
      cleared: clearedBacklogs,
      deadlineMissed: deadlineMissedBacklogs,
      open: totalBacklogs,
      subjectWise: subjectWiseBacklogs
    };
  }

  /**
   * Bulk process results for a semester
   */
  static async bulkProcessResults(results, currentSemester) {
    const processedResults = [];
    const errors = [];

    for (const result of results) {
      try {
        const processed = await this.processExamResult(result, currentSemester);
        processedResults.push({
          studentId: result.studentId,
          subjectId: result.subjectId,
          ...processed
        });
      } catch (error) {
        errors.push({
          studentId: result.studentId,
          subjectId: result.subjectId,
          error: error.message
        });
      }
    }

    return {
      processed: processedResults,
      errors: errors,
      totalProcessed: processedResults.length,
      totalErrors: errors.length
    };
  }
}

module.exports = BacklogService;
