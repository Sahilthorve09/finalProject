const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const CodingSubmission = sequelize.define('CodingSubmission', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  problemId: { type: DataTypes.INTEGER, allowNull: false, references: { model: 'coding_problems', key: 'id' } },
  studentId: { type: DataTypes.INTEGER, allowNull: false, references: { model: 'users', key: 'id' } },
  language: { type: DataTypes.STRING, allowNull: false },
  code: { type: DataTypes.TEXT('long'), allowNull: false },
  status: { type: DataTypes.ENUM('queued','running','accepted','wrong-answer','failed','compilation-error','time-limit'), allowNull: false, defaultValue: 'queued' },
  score: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  time: { type: DataTypes.DECIMAL(10,3), allowNull: true },
  memory: { type: DataTypes.INTEGER, allowNull: true },
  testResults: { type: DataTypes.JSONB, allowNull: true }
}, {
  tableName: 'coding_submissions',
  timestamps: true,
  underscored: true,
  indexes: [ { fields: ['problem_id'] }, { fields: ['student_id'] }, { fields: ['status'] } ]
});

module.exports = CodingSubmission;