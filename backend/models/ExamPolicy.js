const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ExamPolicy = sequelize.define('ExamPolicy', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true,
    comment: 'Policy name (e.g., default, engineering, commerce)'
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Description of the policy'
  },
  // Pass marks for different components
  passMarksTheory: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 40,
    field: 'pass_marks_theory',
    validate: {
      min: 0,
      max: 100
    },
    comment: 'Minimum marks required to pass theory component'
  },
  passMarksPractical: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 40,
    field: 'pass_marks_practical',
    validate: {
      min: 0,
      max: 100
    },
    comment: 'Minimum marks required to pass practical component'
  },
  passMarksTermwork: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 40,
    field: 'pass_marks_termwork',
    validate: {
      min: 0,
      max: 100
    },
    comment: 'Minimum marks required to pass termwork component'
  },
  // Backlog deadline configuration
  backlogDeadlineRules: {
    type: DataTypes.JSONB,
    allowNull: false,
    field: 'backlog_deadline_rules',
    defaultValue: {
      "1": 4, "2": 4, "3": 6, "4": 6, "5": 8, "6": 8, "7": 8, "8": 8
    },
    comment: 'Mapping of semester to deadline semester for backlogs'
  },
  // Year-wise credit targets
  yearCreditTargets: {
    type: DataTypes.JSONB,
    allowNull: false,
    field: 'year_credit_targets',
    defaultValue: {
      "1": 40, "2": 42, "3": 48, "4": 48
    },
    comment: 'Minimum credits required per academic year'
  },
  // Maximum attempts allowed
  maxBacklogAttempts: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 3,
    field: 'max_backlog_attempts',
    comment: 'Maximum attempts allowed for a backlog'
  },
  // Grace marks policy
  graceMarksPolicy: {
    type: DataTypes.JSONB,
    allowNull: true,
    field: 'grace_marks_policy',
    comment: 'Grace marks rules and configurations'
  },
  // Attendance requirements
  minAttendanceTheory: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    defaultValue: 75.00,
    field: 'min_attendance_theory',
    comment: 'Minimum attendance percentage for theory'
  },
  minAttendancePractical: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    defaultValue: 75.00,
    field: 'min_attendance_practical',
    comment: 'Minimum attendance percentage for practical'
  },
  // Additional policy configurations
  allowPartialCredits: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
    field: 'allow_partial_credits',
    comment: 'Whether to award credits for passed components when others fail'
  },
  yearDownThreshold: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    defaultValue: 60.00,
    field: 'year_down_threshold',
    comment: 'Minimum percentage of year credits to avoid year down'
  },
  remedialExamAllowed: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
    field: 'remedial_exam_allowed',
    comment: 'Whether remedial exams are allowed for backlogs'
  },
  // Fees configuration
  examFeePerSubject: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 100.00,
    field: 'exam_fee_per_subject',
    comment: 'Exam fee per regular subject'
  },
  backlogFeePerSubject: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 200.00,
    field: 'backlog_fee_per_subject',
    comment: 'Fee per backlog subject attempt'
  },
  // Policy status
  active: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
    comment: 'Whether this policy is currently active'
  },
  effectiveFrom: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'effective_from',
    comment: 'Date from which this policy is effective'
  },
  effectiveTo: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'effective_to',
    comment: 'Date until which this policy is effective'
  },
  // Department/University specific
  universityId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'university_id',
    references: {
      model: 'universities',
      key: 'id'
    },
    comment: 'University this policy applies to (null for global)'
  },
  departmentId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'department_id',
    references: {
      model: 'departments',
      key: 'id'
    },
    comment: 'Department this policy applies to (null for university-wide)'
  }
}, {
  tableName: 'exam_policies',
  timestamps: true,
  indexes: [
    {
      fields: ['name']
    },
    {
      fields: ['active']
    },
    {
      fields: ['university_id']
    },
    {
      fields: ['department_id']
    },
    {
      fields: ['effective_from']
    },
    {
      fields: ['effective_to']
    }
  ]
});

// Instance methods
ExamPolicy.prototype.getDeadlineSemester = function(failedSemester) {
  const rules = this.backlogDeadlineRules || {};
  return rules[failedSemester.toString()] || failedSemester + 3; // Default fallback
};

ExamPolicy.prototype.getYearCredits = function(academicYear) {
  const targets = this.yearCreditTargets || {};
  return targets[academicYear.toString()] || 40; // Default fallback
};

ExamPolicy.prototype.isPassingGrade = function(component, marks) {
  switch (component.toLowerCase()) {
    case 'theory':
      return marks >= this.passMarksTheory;
    case 'practical':
      return marks >= this.passMarksPractical;
    case 'termwork':
      return marks >= this.passMarksTermwork;
    default:
      return marks >= this.passMarksTheory;
  }
};

ExamPolicy.prototype.calculateExamFee = function(regularSubjects = 0, backlogSubjects = 0) {
  return (regularSubjects * this.examFeePerSubject) + (backlogSubjects * this.backlogFeePerSubject);
};

ExamPolicy.prototype.isAttendanceEligible = function(component, attendancePercentage) {
  switch (component.toLowerCase()) {
    case 'theory':
      return attendancePercentage >= this.minAttendanceTheory;
    case 'practical':
      return attendancePercentage >= this.minAttendancePractical;
    default:
      return attendancePercentage >= this.minAttendanceTheory;
  }
};

ExamPolicy.prototype.shouldYearDown = function(earnedCredits, targetCredits, openBacklogs = 0) {
  const creditPercentage = targetCredits > 0 ? (earnedCredits / targetCredits) * 100 : 0;
  return creditPercentage < this.yearDownThreshold || openBacklogs > 0;
};

// Static methods
ExamPolicy.findActive = async function(universityId = null, departmentId = null) {
  const where = {
    active: true,
    [sequelize.Sequelize.Op.or]: [
      { effectiveFrom: null },
      { effectiveFrom: { [sequelize.Sequelize.Op.lte]: new Date() } }
    ],
    [sequelize.Sequelize.Op.or]: [
      { effectiveTo: null },
      { effectiveTo: { [sequelize.Sequelize.Op.gte]: new Date() } }
    ]
  };

  // Find most specific policy first (department > university > global)
  if (departmentId) {
    where.departmentId = departmentId;
    const policy = await this.findOne({ where, order: [['createdAt', 'DESC']] });
    if (policy) return policy;
    delete where.departmentId;
  }

  if (universityId) {
    where.universityId = universityId;
    where.departmentId = null;
    const policy = await this.findOne({ where, order: [['createdAt', 'DESC']] });
    if (policy) return policy;
    delete where.universityId;
  }

  // Fall back to global policy
  where.universityId = null;
  where.departmentId = null;
  return await this.findOne({ where, order: [['createdAt', 'DESC']] });
};

ExamPolicy.findDefault = async function() {
  return await this.findOne({
    where: { 
      name: 'default',
      active: true 
    }
  });
};

ExamPolicy.createDefault = async function() {
  return await this.findOrCreate({
    where: { name: 'default' },
    defaults: {
      name: 'default',
      description: 'Default exam policy for all programs',
      passMarksTheory: 40,
      passMarksPractical: 40,
      passMarksTermwork: 40,
      backlogDeadlineRules: {
        "1": 4, "2": 4, "3": 6, "4": 6, "5": 8, "6": 8, "7": 8, "8": 8
      },
      yearCreditTargets: {
        "1": 40, "2": 42, "3": 48, "4": 48
      },
      maxBacklogAttempts: 3,
      minAttendanceTheory: 75.00,
      minAttendancePractical: 75.00,
      allowPartialCredits: true,
      yearDownThreshold: 60.00,
      remedialExamAllowed: true,
      examFeePerSubject: 100.00,
      backlogFeePerSubject: 200.00,
      active: true
    }
  });
};

ExamPolicy.validatePolicy = function(policyData) {
  const errors = [];

  // Validate pass marks
  if (policyData.passMarksTheory < 0 || policyData.passMarksTheory > 100) {
    errors.push('Theory pass marks must be between 0 and 100');
  }
  if (policyData.passMarksPractical < 0 || policyData.passMarksPractical > 100) {
    errors.push('Practical pass marks must be between 0 and 100');
  }

  // Validate year credit targets
  if (policyData.yearCreditTargets) {
    for (const [year, credits] of Object.entries(policyData.yearCreditTargets)) {
      if (credits < 0) {
        errors.push(`Credit target for year ${year} cannot be negative`);
      }
    }
  }

  // Validate attendance requirements
  if (policyData.minAttendanceTheory < 0 || policyData.minAttendanceTheory > 100) {
    errors.push('Theory attendance requirement must be between 0 and 100');
  }

  return errors;
};

module.exports = ExamPolicy;
