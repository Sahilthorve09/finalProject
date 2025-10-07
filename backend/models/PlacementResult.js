const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

// Stores placement test outcomes separate from main university exam tables
// Supports both MCQ and Coding results
const PlacementResult = sequelize.define('PlacementResult', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  studentId: { type: DataTypes.INTEGER, allowNull: false, references: { model: 'users', key: 'id' } },
  testType: { type: DataTypes.ENUM('mcq','coding'), allowNull: false },
  // generic scoring
  score: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  total: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  percentage: { type: DataTypes.DECIMAL(5,2), allowNull: false, defaultValue: 0.0 },
  // coding-only fields (optional)
  status: { type: DataTypes.ENUM('submitted','accepted','wrong-answer','failed','compilation-error','time-limit'), allowNull: true },
  language: { type: DataTypes.STRING, allowNull: true },
  problemId: { type: DataTypes.INTEGER, allowNull: true, references: { model: 'coding_problems', key: 'id' } },
  // versioning/context
  versionTag: { type: DataTypes.STRING, allowNull: true },
  // raw details (answers/test results)
  // Use TEXT for maximum MySQL compatibility (some versions lack proper JSON support)
  details: { type: DataTypes.TEXT('long'), allowNull: true },
  isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
}, {
  tableName: 'placement_results',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['student_id'] },
    { fields: ['test_type'] },
    { fields: ['problem_id'] },
    { fields: ['is_active'] },
  ]
});

module.exports = PlacementResult;