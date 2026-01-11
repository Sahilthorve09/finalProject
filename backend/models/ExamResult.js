const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ExamResult = sequelize.define('ExamResult', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  examSessionId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    unique: true,
    references: {
      model: 'exam_sessions',
      key: 'id'
    },
    onDelete: 'CASCADE'
  },
  examId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'exams',
      key: 'id'
    }
  },
  studentId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  totalMarks: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 0
    }
  },
  obtainedMarks: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    defaultValue: 0,
    validate: {
      min: 0
    }
  },
  percentage: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    defaultValue: 0,
    validate: {
      min: 0,
      max: 100
    }
  },
  grade: {
    type: DataTypes.STRING(5),
    allowNull: true
  },
  passed: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  },
  rank: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: {
      min: 1
    }
  },
  questionWiseMarks: {
    type: DataTypes.JSONB, // Store marks for each question
    allowNull: true,
    defaultValue: {}
  },
  autoGradedMarks: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    defaultValue: 0
  },
  manualGradedMarks: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    defaultValue: 0
  },
  bonusMarks: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    defaultValue: 0
  },
  penaltyMarks: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    defaultValue: 0
  },
  feedback: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  strengths: {
    type: DataTypes.JSONB, // Array of topics student did well in
    allowNull: true,
    defaultValue: []
  },
  weaknesses: {
    type: DataTypes.JSONB, // Array of topics student needs to improve
    allowNull: true,
    defaultValue: []
  },
  suggestions: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  gradedBy: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  gradedAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  publishedAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  isPublished: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  },
  isReviewRequested: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  },
  reviewedBy: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  reviewedAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  reviewComments: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  finalMarks: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: true // Set after review if applicable
  },
  // Component-wise marks and pass status
  theoryMarks: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: true,
    field: 'theory_marks',
    comment: 'Marks obtained in theory component'
  },
  practicalMarks: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: true,
    field: 'practical_marks', 
    comment: 'Marks obtained in practical component'
  },
  termworkMarks: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: true,
    field: 'termwork_marks',
    comment: 'Marks obtained in termwork component'
  },
  theoryPass: {
    type: DataTypes.BOOLEAN,
    allowNull: true,
    field: 'theory_pass',
    comment: 'Whether student passed theory component'
  },
  practicalPass: {
    type: DataTypes.BOOLEAN,
    allowNull: true,
    field: 'practical_pass',
    comment: 'Whether student passed practical component'
  },
  termworkPass: {
    type: DataTypes.BOOLEAN,
    allowNull: true,
    field: 'termwork_pass',
    comment: 'Whether student passed termwork component'
  },
  // Subject and semester info for easier queries
  subjectId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'subject_id',
    references: {
      model: 'subjects',
      key: 'id'
    },
    comment: 'Reference to subject (derived from exam)'
  },
  semester: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: {
      min: 1,
      max: 8
    },
    comment: 'Semester when exam was taken'
  },
  academicYear: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'academic_year',
    validate: {
      min: 1,
      max: 4
    },
    comment: 'Academic year when exam was taken'
  },
  creditsEarned: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    field: 'credits_earned',
    comment: 'Credits earned based on passed components'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true
  }
}, {
  tableName: 'exam_results',
  timestamps: true,
  underscored: true,
  indexes: [
    {
      fields: ['exam_id']
    },
    {
      fields: ['student_id']
    },
    {
      fields: ['exam_session_id']
    },
    {
      fields: ['percentage']
    },
    {
      fields: ['rank']
    },
    {
      fields: ['graded_by']
    },
    {
      fields: ['is_published']
    },
    {
      fields: ['is_review_requested']
    },
    {
      fields: ['graded_at']
    },
    {
      unique: true,
      fields: ['exam_id', 'student_id', 'exam_session_id']
    }
  ]
});

// Instance methods for component tracking
ExamResult.prototype.getFailedComponents = function() {
  const failed = [];
  if (this.theoryPass === false) failed.push('theory');
  if (this.practicalPass === false) failed.push('practical');
  if (this.termworkPass === false) failed.push('termwork');
  return failed;
};

ExamResult.prototype.getPassedComponents = function() {
  const passed = [];
  if (this.theoryPass === true) passed.push('theory');
  if (this.practicalPass === true) passed.push('practical');
  if (this.termworkPass === true) passed.push('termwork');
  return passed;
};

ExamResult.prototype.hasFailedComponents = function() {
  return this.getFailedComponents().length > 0;
};

ExamResult.prototype.isCompletePass = function() {
  return this.getFailedComponents().length === 0;
};

ExamResult.prototype.getComponentMarks = function(component) {
  switch (component.toLowerCase()) {
    case 'theory':
      return this.theoryMarks;
    case 'practical':
      return this.practicalMarks;
    case 'termwork':
      return this.termworkMarks;
    default:
      return null;
  }
};

ExamResult.prototype.getComponentPassStatus = function(component) {
  switch (component.toLowerCase()) {
    case 'theory':
      return this.theoryPass;
    case 'practical':
      return this.practicalPass;
    case 'termwork':
      return this.termworkPass;
    default:
      return null;
  }
};

// Static methods for querying results
ExamResult.findByStudentAndSemester = async function(studentId, semester) {
  return await this.findAll({
    where: {
      studentId,
      semester,
      isActive: true,
      isPublished: true
    },
    include: [{
      model: require('./Subject'),
      as: 'subject'
    }],
    order: [['createdAt', 'DESC']]
  });
};

ExamResult.findByStudentAndYear = async function(studentId, academicYear) {
  return await this.findAll({
    where: {
      studentId,
      academicYear,
      isActive: true,
      isPublished: true
    },
    include: [{
      model: require('./Subject'),
      as: 'subject'
    }],
    order: [['semester', 'ASC'], ['createdAt', 'DESC']]
  });
};

ExamResult.findFailedResults = async function(studentId, semester = null) {
  const where = {
    studentId,
    isActive: true,
    isPublished: true,
    [sequelize.Sequelize.Op.or]: [
      { theoryPass: false },
      { practicalPass: false },
      { termworkPass: false }
    ]
  };
  
  if (semester) {
    where.semester = semester;
  }
  
  return await this.findAll({
    where,
    include: [{
      model: require('./Subject'),
      as: 'subject'
    }],
    order: [['semester', 'ASC'], ['createdAt', 'DESC']]
  });
};

module.exports = ExamResult;
