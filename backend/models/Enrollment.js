const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Enrollment = sequelize.define('Enrollment', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  studentId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'Reference to Student User'
  },
  courseId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'courses',
      key: 'id'
    },
    comment: 'Reference to Course'
  },
  enrollmentDate: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
    comment: 'Date when student enrolled'
  },
  status: {
    type: DataTypes.ENUM('enrolled', 'completed', 'dropped', 'failed'),
    defaultValue: 'enrolled',
    comment: 'Enrollment status'
  },
  grade: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Final grade for the course'
  },
  gradePoints: {
    type: DataTypes.DECIMAL(3, 2),
    allowNull: true,
    comment: 'Grade points (e.g., 8.5 out of 10)'
  },
  attendance: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: true,
    defaultValue: 0,
    comment: 'Overall attendance percentage'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Whether enrollment is currently active'
  }
}, {
  indexes: [
    {
      unique: true,
      fields: ['student_id', 'course_id']
    },
    {
      fields: ['student_id', 'status']
    },
    {
      fields: ['course_id', 'status']
    }
  ]
});

module.exports = Enrollment;
