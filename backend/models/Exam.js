const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Exam = sequelize.define('Exam', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  title: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [1, 255]
    }
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  subject: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  department: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  year: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 1,
      max: 4
    }
  },
  semester: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 1,
      max: 8
    }
  },
  examType: {
    type: DataTypes.ENUM('mid-term', 'final', 'quiz', 'assignment', 'practical'),
    allowNull: false,
    defaultValue: 'quiz'
  },
  totalMarks: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 100,
    validate: {
      min: 1
    }
  },
  passingMarks: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 40,
    validate: {
      min: 0
    }
  },
  duration: {
    type: DataTypes.INTEGER, // Duration in minutes
    allowNull: false,
    defaultValue: 60,
    validate: {
      min: 1
    }
  },
  startTime: {
    type: DataTypes.DATE,
    allowNull: false,
    validate: {
      isDate: true
    }
  },
  endTime: {
    type: DataTypes.DATE,
    allowNull: false,
    validate: {
      isDate: true,
      isAfterStart(value) {
        if (this.startTime && value <= this.startTime) {
          throw new Error('End time must be after start time');
        }
      }
    }
  },
  instructions: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  isPublished: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  },
  allowLateSubmission: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  },
  lateSubmissionPenalty: {
    type: DataTypes.INTEGER, // Percentage penalty for late submission
    allowNull: false,
    defaultValue: 10,
    validate: {
      min: 0,
      max: 100
    }
  },
  maxAttempts: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1,
    validate: {
      min: 1
    }
  },
  shuffleQuestions: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  },
  shuffleOptions: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  },
  showResultsImmediately: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  },
  allowReviewAfterSubmission: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true
  },
  createdBy: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  updatedBy: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true
  }
}, {
  tableName: 'exams',
  timestamps: true,
  underscored: true,
  indexes: [
    {
      fields: ['department', 'year', 'semester']
    },
    {
      fields: ['subject']
    },
    {
      fields: ['exam_type']
    },
    {
      fields: ['start_time', 'end_time']
    },
    {
      fields: ['is_published', 'is_active']
    },
    {
      fields: ['created_by']
    }
  ],
  validate: {
    passingMarksNotMoreThanTotal() {
      if (this.passingMarks > this.totalMarks) {
        throw new Error('Passing marks cannot be more than total marks');
      }
    }
  }
});

module.exports = Exam;
