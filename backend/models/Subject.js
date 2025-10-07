const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Subject = sequelize.define('Subject', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'Subject name (e.g., Data Structures)'
  },
  code: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    comment: 'Subject code (e.g., CS201)'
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
  department: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'Legacy department name - use departmentId for new implementations'
  },
  year: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 1,
      max: 4
    },
    comment: 'Academic year'
  },
  credits: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 3,
    comment: 'Subject credits'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Whether subject is currently active'
  }
}, {
  indexes: [
    {
      fields: ['department', 'year']
    },
    {
      fields: ['code']
    }
  ]
});

module.exports = Subject;
