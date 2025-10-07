const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Attendance = sequelize.define('Attendance', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  enrollmentId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'enrollments',
      key: 'id'
    },
    comment: 'Reference to Enrollment'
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
  studentId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'Reference to Student'
  },
  date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
    comment: 'Date of attendance'
  },
  status: {
    type: DataTypes.ENUM('present', 'absent', 'late', 'excused'),
    allowNull: false,
    comment: 'Attendance status'
  },
  timeIn: {
    type: DataTypes.TIME,
    allowNull: true,
    comment: 'Time student arrived'
  },
  timeOut: {
    type: DataTypes.TIME,
    allowNull: true,
    comment: 'Time student left'
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Additional notes about attendance'
  },
  markedBy: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'Faculty who marked attendance'
  },
  markedAt: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
    comment: 'When attendance was marked'
  }
}, {
  indexes: [
    {
      unique: true,
      fields: ['enrollment_id', 'date']
    },
    {
      fields: ['student_id', 'date']
    },
    {
      fields: ['course_id', 'date']
    },
    {
      fields: ['date', 'status']
    }
  ]
});

module.exports = Attendance;
