const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Course = sequelize.define('Course', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  subjectId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'subjects',
      key: 'id'
    },
    comment: 'Reference to Subject'
  },
  facultyId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'Reference to Faculty User'
  },
  universityId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'universities',
      key: 'id'
    },
    comment: 'Reference to University'
  },
  departmentId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'departments',
      key: 'id'
    },
    comment: 'Reference to Department'
  },
  year: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 1,
      max: 4
    },
    comment: 'Academic year for this course'
  },
  semester: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 1,
      max: 8
    },
    comment: 'Semester number'
  },
  academicYear: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'Academic year period (e.g., 2024-25)'
  },
  maxStudents: {
    type: DataTypes.INTEGER,
    defaultValue: 60,
    comment: 'Maximum number of students allowed'
  },
  currentEnrollment: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'Current number of enrolled students'
  },
  status: {
    type: DataTypes.ENUM('active', 'completed', 'cancelled'),
    defaultValue: 'active',
    comment: 'Course status'
  },
  startDate: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Course start date'
  },
  endDate: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Course end date'
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Course description or notes'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Whether course is currently active'
  }
}, {
  indexes: [
    {
      fields: ['faculty_id', 'academic_year']
    },
    {
      fields: ['department_id', 'year', 'semester']
    },
    {
      fields: ['subject_id', 'academic_year']
    },
    {
      unique: true,
      fields: ['subject_id', 'faculty_id', 'academic_year', 'semester']
    }
  ]
});

module.exports = Course;
