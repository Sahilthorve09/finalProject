const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const AttendanceSession = sequelize.define('AttendanceSession', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  courseId: { type: DataTypes.INTEGER, allowNull: false },
  facultyId: { type: DataTypes.INTEGER, allowNull: false },
  code: { type: DataTypes.STRING(64), allowNull: false, unique: true },
  status: { type: DataTypes.ENUM('open', 'closed', 'expired'), allowNull: false, defaultValue: 'open' },
  startsAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  expiresAt: { type: DataTypes.DATE, allowNull: false },
  lat: { type: DataTypes.DECIMAL(10, 7), allowNull: true },
  lng: { type: DataTypes.DECIMAL(10, 7), allowNull: true },
  radiusMeters: { type: DataTypes.INTEGER, allowNull: true, defaultValue: 100 },
}, {
  indexes: [
    { fields: ['course_id'] },
    { fields: ['faculty_id'] },
    { fields: ['status'] },
    { unique: true, fields: ['code'] }
  ]
});

module.exports = AttendanceSession;
