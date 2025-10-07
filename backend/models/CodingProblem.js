const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const CodingProblem = sequelize.define('CodingProblem', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING, allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: false },
  difficulty: { type: DataTypes.ENUM('easy','medium','hard'), allowNull: false, defaultValue: 'medium' },
  tags: { type: DataTypes.JSONB, allowNull: true },
  allowedLanguages: { type: DataTypes.JSONB, allowNull: false, defaultValue: ['c','cpp','java','python','javascript'] },
  starterCode: { type: DataTypes.JSONB, allowNull: true },
  inlineTests: { type: DataTypes.JSONB, allowNull: true }, // [{ input:any, output:any }]
  constraints: { type: DataTypes.TEXT, allowNull: true },
  isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
}, {
  tableName: 'coding_problems',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['difficulty'] },
    { fields: ['is_active'] }
  ]
});

module.exports = CodingProblem;