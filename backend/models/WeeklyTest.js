const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const WeeklyTest = sequelize.define('WeeklyTest', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  weekStart: { type: DataTypes.DATEONLY, allowNull: false },
  weekEnd: { type: DataTypes.DATEONLY, allowNull: false },
  aptitudeExamId: { type: DataTypes.INTEGER, allowNull: true, references: { model: 'exams', key: 'id' } },
  technicalExamId: { type: DataTypes.INTEGER, allowNull: true, references: { model: 'exams', key: 'id' } },
  codingProblemIds: { type: DataTypes.JSONB, allowNull: true },
  isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
}, {
  tableName: 'weekly_tests',
  timestamps: true,
  underscored: true,
  indexes: [ { fields: ['week_start','week_end'] }, { fields: ['is_active'] } ]
});

module.exports = WeeklyTest;