const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const BankQuestion = sequelize.define('BankQuestion', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  category: { type: DataTypes.ENUM('aptitude','technical'), allowNull: false },
  topic: { type: DataTypes.STRING, allowNull: true },
  tags: { type: DataTypes.JSONB, allowNull: true },
  difficulty: { type: DataTypes.ENUM('easy','medium','hard'), allowNull: false, defaultValue: 'medium' },
  questionText: { type: DataTypes.TEXT, allowNull: false },
  options: { type: DataTypes.JSONB, allowNull: false },
  correctAnswer: { type: DataTypes.TEXT, allowNull: false },
  explanation: { type: DataTypes.TEXT, allowNull: true },
  isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
}, {
  tableName: 'bank_questions',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['category'] },
    { fields: ['difficulty'] },
    { fields: ['is_active'] }
  ]
});

module.exports = BankQuestion;