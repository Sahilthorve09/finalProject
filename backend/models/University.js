const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const University = sequelize.define('University', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    comment: 'University name (e.g., Alard University)'
  },
  code: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    comment: 'University code (e.g., ALRD)'
  },
  location: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'University location (e.g., Pune, Maharashtra)'
  },
  type: {
    type: DataTypes.STRING,
    allowNull: true,
    defaultValue: 'Private',
    comment: 'University type (e.g., Private, Government, Deemed)'
  },
  establishedYear: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: 'Year when university was established'
  },
  website: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Official website URL'
  },
  email: {
    type: DataTypes.STRING,
    allowNull: true,
    validate: {
      isEmail: true
    },
    comment: 'Official email address'
  },
  phone: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Official phone number'
  },
  address: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Complete address'
  },
  logo: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Logo image URL/path'
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'University description'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Whether university is currently active'
  }
}, {
  indexes: [
    {
      fields: ['name']
    },
    {
      fields: ['code']
    },
    {
      fields: ['is_active']
    }
  ]
});

module.exports = University;
