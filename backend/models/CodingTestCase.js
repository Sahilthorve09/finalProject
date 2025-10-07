const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const CodingTestCase = sequelize.define('CodingTestCase', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  problemId: { type: DataTypes.INTEGER, allowNull: false, references: { model: 'coding_problems', key: 'id' }, onDelete: 'CASCADE' },
  input: { type: DataTypes.TEXT, allowNull: false },
  output: { type: DataTypes.TEXT, allowNull: false },
  isHidden: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  weight: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 }
}, {
  tableName: 'coding_test_cases',
  timestamps: true,
  underscored: true,
  indexes: [ { fields: ['problem_id'] }, { fields: ['is_hidden'] } ]
});

module.exports = CodingTestCase;