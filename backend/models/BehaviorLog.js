const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const BehaviorLog = sequelize.define('BehaviorLog', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  eventType: {
    type: DataTypes.ENUM(
      'login', 
      'logout', 
      'access_resource', 
      'failed_login', 
      'password_change',
      'role_change',
      'permission_denied',
      'api_call'
    ),
    allowNull: false
  },
  ipAddress: {
    type: DataTypes.STRING(45), // IPv6 compatible
    allowNull: true
  },
  userAgent: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  deviceFingerprint: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  location: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Geolocation data: {country, city, lat, lon}'
  },
  timestamp: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  success: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true
  },
  riskScore: {
    type: DataTypes.FLOAT,
    allowNull: true,
    comment: 'Calculated risk score 0-100'
  },
  anomalyDetected: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  metadata: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Additional context data'
  }
}, {
  tableName: 'behavior_logs',
  timestamps: true,
  indexes: [
    { fields: ['userId'] },
    { fields: ['eventType'] },
    { fields: ['timestamp'] },
    { fields: ['ipAddress'] },
    { fields: ['anomalyDetected'] }
  ]
});

module.exports = BehaviorLog;
