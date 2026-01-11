const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const PolicyRule = sequelize.define('PolicyRule', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(255),
    allowNull: false,
    unique: true
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  effect: {
    type: DataTypes.ENUM('allow', 'deny'),
    allowNull: false,
    defaultValue: 'allow'
  },
  priority: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'Higher priority rules evaluated first'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  // RBAC: Role-based conditions
  roles: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Array of roles this policy applies to'
  },
  // ABAC: Attribute-based conditions
  conditions: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Attribute-based conditions (time, location, department, etc.)'
  },
  // Resources this policy applies to
  resources: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'API endpoints or resources this policy governs'
  },
  // Actions allowed/denied
  actions: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'HTTP methods or operations (GET, POST, etc.)'
  },
  // Additional metadata
  metadata: {
    type: DataTypes.JSONB,
    allowNull: true
  }
}, {
  tableName: 'policy_rules',
  timestamps: true,
  indexes: [
    { fields: ['isActive'] },
    { fields: ['priority'] },
    { fields: ['effect'] }
  ]
});

module.exports = PolicyRule;
