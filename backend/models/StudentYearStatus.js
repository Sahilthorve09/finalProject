const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const StudentYearStatus = sequelize.define('StudentYearStatus', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  studentId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'student_id',
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'Reference to student'
  },
  academicYear: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'academic_year',
    validate: {
      min: 1,
      max: 4
    },
    comment: 'Academic year (1-4)'
  },
  semStart: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'sem_start',
    validate: {
      min: 1,
      max: 7
    },
    comment: 'Starting semester of the academic year (e.g., 1, 3, 5, 7)'
  },
  semEnd: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'sem_end',
    validate: {
      min: 2,
      max: 8
    },
    comment: 'Ending semester of the academic year (e.g., 2, 4, 6, 8)'
  },
  targetCredits: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'target_credits',
    comment: 'Required credits for this academic year'
  },
  earnedCredits: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    field: 'earned_credits',
    comment: 'Credits earned in this academic year'
  },
  backlogOpenCount: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    field: 'backlog_open_count',
    comment: 'Number of open backlogs at year end'
  },
  yearDown: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
    field: 'year_down',
    comment: 'Whether student got year down'
  },
  yearDownReason: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'year_down_reason',
    comment: 'Reason for year down: credit_shortfall, deadline_missed, both'
  },
  evaluatedAt: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'evaluated_at',
    comment: 'When this year status was finalized'
  },
  creditBreakdown: {
    type: DataTypes.JSONB,
    allowNull: true,
    field: 'credit_breakdown',
    comment: 'Detailed breakdown of credits by semester and subject'
  },
  backlogDetails: {
    type: DataTypes.JSONB,
    allowNull: true,
    field: 'backlog_details',
    comment: 'Details of backlogs at evaluation time'
  },
  promotionEligible: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
    field: 'promotion_eligible',
    comment: 'Whether student is eligible for promotion to next year'
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Additional notes about year status'
  }
}, {
  tableName: 'student_year_status',
  timestamps: true,
  indexes: [
    {
      fields: ['student_id']
    },
    {
      fields: ['academic_year']
    },
    {
      fields: ['year_down']
    },
    {
      fields: ['promotion_eligible']
    },
    {
      unique: true,
      fields: ['student_id', 'academic_year']
    }
  ]
});

// Instance methods
StudentYearStatus.prototype.getCreditDeficit = function() {
  return Math.max(0, this.targetCredits - this.earnedCredits);
};

StudentYearStatus.prototype.getCreditPercentage = function() {
  return this.targetCredits > 0 ? (this.earnedCredits / this.targetCredits) * 100 : 0;
};

StudentYearStatus.prototype.isYearComplete = function() {
  return this.earnedCredits >= this.targetCredits && this.backlogOpenCount === 0;
};

StudentYearStatus.prototype.canPromoteToNextYear = function() {
  return this.promotionEligible && !this.yearDown;
};

StudentYearStatus.prototype.getStatus = function() {
  if (this.yearDown) {
    return 'year_down';
  } else if (this.isYearComplete()) {
    return 'completed';
  } else if (this.evaluatedAt) {
    return 'promotion_with_backlog';
  } else {
    return 'in_progress';
  }
};

StudentYearStatus.prototype.markEvaluated = async function() {
  return await this.update({
    evaluatedAt: new Date()
  });
};

// Static methods
StudentYearStatus.findCurrentYear = async function(studentId) {
  return await this.findOne({
    where: {
      studentId: studentId,
      evaluatedAt: null
    },
    order: [['academicYear', 'DESC']]
  });
};

StudentYearStatus.findByYear = async function(studentId, academicYear) {
  return await this.findOne({
    where: {
      studentId: studentId,
      academicYear: academicYear
    }
  });
};

StudentYearStatus.getProgressSummary = async function(studentId) {
  const yearStatuses = await this.findAll({
    where: { studentId },
    order: [['academicYear', 'ASC']]
  });

  const summary = {
    totalYears: yearStatuses.length,
    completedYears: yearStatuses.filter(y => y.isYearComplete()).length,
    yearDowns: yearStatuses.filter(y => y.yearDown).length,
    totalCreditsEarned: yearStatuses.reduce((sum, y) => sum + y.earnedCredits, 0),
    totalCreditsTarget: yearStatuses.reduce((sum, y) => sum + y.targetCredits, 0),
    currentYear: yearStatuses.find(y => !y.evaluatedAt),
    lastEvaluatedYear: yearStatuses.filter(y => y.evaluatedAt).pop()
  };

  summary.overallPercentage = summary.totalCreditsTarget > 0 
    ? (summary.totalCreditsEarned / summary.totalCreditsTarget) * 100 
    : 0;

  return {
    summary,
    yearStatuses
  };
};

StudentYearStatus.createOrUpdate = async function(data) {
  const existing = await this.findOne({
    where: {
      studentId: data.studentId,
      academicYear: data.academicYear
    }
  });

  if (existing) {
    return await existing.update(data);
  } else {
    return await this.create(data);
  }
};

StudentYearStatus.evaluateYear = async function(studentId, academicYear, data) {
  const yearStatus = await this.createOrUpdate({
    studentId,
    academicYear,
    ...data,
    evaluatedAt: new Date()
  });

  return yearStatus;
};

StudentYearStatus.getYearDownStudents = async function(academicYear = null) {
  const where = { yearDown: true };
  if (academicYear) {
    where.academicYear = academicYear;
  }

  return await this.findAll({
    where,
    include: [{
      model: require('./User'),
      as: 'student',
      attributes: ['id', 'firstName', 'lastName', 'email', 'rollNumber', 'studentId']
    }],
    order: [['academicYear', 'DESC'], ['createdAt', 'DESC']]
  });
};

module.exports = StudentYearStatus;
