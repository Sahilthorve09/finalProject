const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Schedule = sequelize.define('Schedule', {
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
  dayOfWeek: {
    type: DataTypes.ENUM('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'),
    allowNull: false,
    comment: 'Day of the week for the class'
  },
  startTime: {
    type: DataTypes.TIME,
    allowNull: false,
    comment: 'Class start time'
  },
  endTime: {
    type: DataTypes.TIME,
    allowNull: false,
    comment: 'Class end time'
  },
  room: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Classroom or room number'
  },
  teacher: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Teacher name'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Whether this schedule is currently active'
  }
}, {
  indexes: [
    {
      fields: ['subject_id']
    },
    {
      fields: ['day_of_week']
    },
    {
      fields: ['subject_id', 'day_of_week']
    }
  ]
});

module.exports = Schedule;
