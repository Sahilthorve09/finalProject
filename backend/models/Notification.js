const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Notification = sequelize.define('Notification', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  senderId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'User who sent the notification'
  },
  recipientId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'Specific recipient (null for broadcast)'
  },
  universityId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'universities',
      key: 'id'
    },
    comment: 'University scope (null for all universities)'
  },
  departmentId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'departments',
      key: 'id'
    },
    comment: 'Department scope (null for all departments)'
  },
  year: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: {
      min: 1,
      max: 4
    },
    comment: 'Year scope (null for all years)'
  },
  targetRole: {
    type: DataTypes.ENUM('all', 'admin', 'faculty', 'student'),
    defaultValue: 'all',
    comment: 'Target user role'
  },
  type: {
    type: DataTypes.ENUM('announcement', 'alert', 'reminder', 'grade', 'attendance', 'assignment', 'general', 'query'),
    allowNull: false,
    comment: 'Type of notification'
  },
  priority: {
    type: DataTypes.ENUM('low', 'medium', 'high', 'urgent'),
    defaultValue: 'medium',
    comment: 'Notification priority'
  },
  title: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'Notification title'
  },
  message: {
    type: DataTypes.TEXT,
    allowNull: false,
    comment: 'Notification message'
  },
  actionUrl: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'URL for action button (optional)'
  },
  actionText: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Text for action button (optional)'
  },
  scheduledFor: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Schedule notification for future delivery'
  },
  expiresAt: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'When notification expires'
  },
  isRead: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Whether notification has been read'
  },
  readAt: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'When notification was read'
  },
  isSent: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Whether notification has been sent'
  },
  sentAt: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'When notification was sent'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Whether notification is active'
  }
}, {
  indexes: [
    {
      fields: ['recipient_id', 'is_read']
    },
    {
      fields: ['sender_id', 'created_at']
    },
    {
      fields: ['type', 'priority']
    },
    {
      fields: ['university_id', 'department_id', 'year']
    },
    {
      fields: ['target_role', 'is_sent']
    },
    {
      fields: ['scheduled_for', 'is_sent']
    }
  ]
});

module.exports = Notification;
