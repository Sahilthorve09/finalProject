const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Question = sequelize.define('Question', {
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
  questionText: {
    type: DataTypes.TEXT,
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  questionType: {
    type: DataTypes.ENUM('multiple-choice', 'true-false', 'short-answer', 'essay', 'fill-in-blank'),
    allowNull: false,
    defaultValue: 'multiple-choice'
  },
  marks: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1,
    validate: {
      min: 1
    }
  },
  orderIndex: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1,
    validate: {
      min: 1
    }
  },
  options: {
    type: DataTypes.JSONB, // Store options as JSON array
    allowNull: true,
    validate: {
      isValidOptions(value) {
        if (this.questionType === 'multiple-choice' || this.questionType === 'true-false') {
          if (!value || !Array.isArray(value) || value.length < 2) {
            throw new Error('Multiple choice and true/false questions must have at least 2 options');
          }
        }
      }
    }
  },
  correctAnswer: {
    type: DataTypes.TEXT, // Store correct answer(s)
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  explanation: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  difficulty: {
    type: DataTypes.ENUM('easy', 'medium', 'hard'),
    allowNull: false,
    defaultValue: 'medium'
  },
  tags: {
    type: DataTypes.JSONB, // Store tags as JSON array
    allowNull: true
  },
  attachments: {
    type: DataTypes.JSONB, // Store file attachments as JSON array
    allowNull: true
  },
  isRequired: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true
  }
}, {
  tableName: 'questions',
  timestamps: true,
  underscored: true,
  indexes: [
    {
      fields: ['exam_id']
    },
    {
      fields: ['question_type']
    },
    {
      fields: ['difficulty']
    },
    {
      fields: ['order_index']
    },
    {
      fields: ['is_active']
    },
    {
      unique: true,
      fields: ['exam_id', 'order_index']
    }
  ]
});

module.exports = Question;
