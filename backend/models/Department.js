const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Department = sequelize.define('Department', {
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
    comment: 'Reference to University'
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'Department name (e.g., Computer Science and Engineering)'
  },
  code: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'Department code (e.g., CSE)'
  },
  fullName: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Full department name if different from name'
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Department description'
  },
  annualFees: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 100000.00,
    comment: 'Annual fees in currency units'
  },
  currency: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'INR',
    comment: 'Fee currency (INR, USD, etc.)'
  },
  duration: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 4,
    comment: 'Course duration in years'
  },
  totalSemesters: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 8,
    comment: 'Total number of semesters'
  },
  degree: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'B.Tech',
    comment: 'Degree type (B.Tech, B.E., etc.)'
  },
  specializations: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Array of available specializations'
  },
  eligibilityCriteria: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Eligibility criteria for admission'
  },
  facultyCount: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: 0,
    comment: 'Number of faculty members'
  },
  labFacilities: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Array of available lab facilities'
  },
  intakeCapacity: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: 60,
    comment: 'Annual student intake capacity'
  },
  establishedYear: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: 'Year when department was established'
  },
  accreditation: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Accreditation details (NAAC, NBA, etc.)'
  },
  headOfDepartment: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Name of Head of Department'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Whether department is currently active'
  }
}, {
  indexes: [
    {
      fields: ['university_id']
    },
    {
      fields: ['name']
    },
    {
      fields: ['code']
    },
    {
      fields: ['university_id', 'name'],
      unique: true
    },
    {
      fields: ['university_id', 'code'],
      unique: true
    },
    {
      fields: ['is_active']
    }
  ]
});

module.exports = Department;
