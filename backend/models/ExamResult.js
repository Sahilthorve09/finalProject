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

module.exports = ExamResult;
