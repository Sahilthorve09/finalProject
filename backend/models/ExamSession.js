const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ExamSession = sequelize.define('ExamSession', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  examId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'exams',
      key: 'id'
    },
    onDelete: 'CASCADE'
  },
  studentId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  attemptNumber: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1,
    validate: {
      min: 1
    }
  },
  startedAt: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  submittedAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  timeSpent: {
    type: DataTypes.INTEGER, // Time spent in minutes
    allowNull: true
  },
  status: {
    type: DataTypes.ENUM('in-progress', 'submitted', 'auto-submitted', 'abandoned'),
    allowNull: false,
    defaultValue: 'in-progress'
  },
  responses: {
    type: DataTypes.JSONB, // Store all question responses as JSON
    allowNull: true,
    defaultValue: {}
  },
  ipAddress: {
    type: DataTypes.STRING(45), // IPv6 support
    allowNull: true
  },
  userAgent: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  browserFingerprint: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  tabSwitches: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  suspiciousActivity: {
    type: DataTypes.JSONB, // Log suspicious activities
    allowNull: true,
    defaultValue: []
  },
  warnings: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  isLateSubmission: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  },
  penaltyApplied: {
    type: DataTypes.INTEGER, // Percentage penalty applied
    allowNull: false,
    defaultValue: 0
  },
  autoGraded: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  },
  needsManualGrading: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true
  }
}, {
  tableName: 'exam_sessions',
  timestamps: true,
  underscored: true,
  indexes: [
    {
      fields: ['examId']
    },
    {
      fields: ['studentId']
    },
    {
      fields: ['status']
    },
    {
      fields: ['startedAt']
    },
    {
      fields: ['submittedAt']
    },
    {
      fields: ['needsManualGrading']
    },
    {
      unique: true,
      fields: ['examId', 'studentId', 'attemptNumber']
    }
  ]
});

module.exports = ExamSession;
