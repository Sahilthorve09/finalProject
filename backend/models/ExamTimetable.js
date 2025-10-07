const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ExamTimetable = sequelize.define('ExamTimetable', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  universityId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'universities',
      key: 'id'
    },
    comment: 'University that owns this timetable'
  },
  departmentId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'departments',
      key: 'id'
    },
    comment: 'Department (null for all departments)'
  },
  year: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 1,
      max: 4
    },
    comment: 'Academic year (1, 2, 3, 4)'
  },
  examType: {
    type: DataTypes.ENUM('insem', 'endsem', 'remedial', 'special'),
    allowNull: false,
    comment: 'Type of exam'
  },
  title: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'Timetable title (e.g., "First Year Internal Exam Timetable")'
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Additional description or notes'
  },
  pdfFileName: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'Original filename of uploaded PDF'
  },
  pdfFilePath: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'Stored file path on server'
  },
  fileSize: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: 'File size in bytes'
  },
  examStartDate: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'When the exam period starts'
  },
  examEndDate: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'When the exam period ends'
  },
  publishedBy: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'Admin/Faculty who published this timetable'
  },
  publishedAt: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
    comment: 'When the timetable was published'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Whether this timetable is active'
  },
  downloadCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'Number of times this timetable has been downloaded'
  },
  notificationSent: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Whether notification has been sent for this timetable'
  }
}, {
  tableName: 'exam_timetables',
  timestamps: true,
  underscored: true,
  indexes: [
    {
      fields: ['university_id', 'year', 'exam_type', 'is_active']
    },
    {
      fields: ['department_id', 'year', 'exam_type']
    },
    {
      fields: ['published_by', 'published_at']
    },
    {
      fields: ['exam_type', 'year', 'published_at']
    }
  ]
});

module.exports = ExamTimetable;
