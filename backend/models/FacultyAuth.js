const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');
const { sequelize } = require('../config/database');

const FacultyAuth = sequelize.define('FacultyAuth', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  facultyId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    unique: true,
    comment: 'Reference to faculty ID from main database'
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true,
    },
    comment: 'Faculty email for authentication'
  },
  employeeId: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    comment: 'Unique employee ID for faculty'
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      len: [6, 255],
    },
    comment: 'Encrypted password'
  },
  tempPassword: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Temporary password for first login'
  },
  mustChangePassword: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Force password change on next login'
  },
  facultyRole: {
    type: DataTypes.ENUM('principal', 'hod', 'faculty'),
    allowNull: false,
    comment: 'Faculty hierarchy role'
  },
  universityId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: 'Reference to university ID'
  },
  departmentId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: 'Reference to department ID'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Whether the faculty account is active'
  },
  isLocked: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Whether the account is locked due to failed attempts'
  },
  lockoutUntil: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Account lockout expiry time'
  },
  failedLoginAttempts: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'Number of consecutive failed login attempts'
  },
  maxFailedAttempts: {
    type: DataTypes.INTEGER,
    defaultValue: 5,
    comment: 'Maximum allowed failed attempts before lockout'
  },
  lockoutDurationMinutes: {
    type: DataTypes.INTEGER,
    defaultValue: 30,
    comment: 'Lockout duration in minutes'
  },
  lastLogin: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Last successful login timestamp'
  },
  lastLoginIP: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'IP address of last login'
  },
  lastFailedLogin: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Last failed login attempt timestamp'
  },
  lastFailedLoginIP: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'IP address of last failed login attempt'
  },
  passwordChangedAt: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'When the password was last changed'
  },
  resetPasswordToken: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Token for password reset'
  },
  resetPasswordExpires: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Password reset token expiry'
  },
  twoFactorEnabled: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Whether two-factor authentication is enabled'
  },
  twoFactorSecret: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Secret for two-factor authentication'
  },
  sessionToken: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Current active session token'
  },
  sessionExpires: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Session expiry timestamp'
  },
  refreshToken: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Refresh token for session renewal'
  },
  refreshTokenExpires: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Refresh token expiry timestamp'
  },
  loginHistory: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Array of recent login history with timestamps and IPs'
  },
  permissions: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Faculty-specific permissions and access rights'
  },
  assignedDepartments: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Array of department IDs this faculty can access'
  },
  canManageFaculty: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Permission to create/manage other faculty accounts'
  },
  securityQuestions: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Security questions and hashed answers for account recovery'
  },
  auditLog: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Log of security-related events for this account'
  },
}, {
  tableName: 'faculty_auth',
  hooks: {
    beforeCreate: async (facultyAuth) => {
      if (facultyAuth.password) {
        const salt = await bcrypt.genSalt(12);
        facultyAuth.password = await bcrypt.hash(facultyAuth.password, salt);
      }
      facultyAuth.passwordChangedAt = new Date();
    },
    beforeUpdate: async (facultyAuth) => {
      if (facultyAuth.changed('password')) {
        const salt = await bcrypt.genSalt(12);
        facultyAuth.password = await bcrypt.hash(facultyAuth.password, salt);
        facultyAuth.passwordChangedAt = new Date();
      }
    },
  },
  indexes: [
    {
      unique: true,
      fields: ['email']
    },
    {
      unique: true,
      fields: ['employee_id']
    },
    {
      unique: true,
      fields: ['faculty_id']
    },
    {
      fields: ['faculty_role']
    },
    {
      fields: ['department_id']
    },
    {
      fields: ['is_active']
    },
    {
      fields: ['is_locked']
    },
    {
      fields: ['last_login']
    }
  ]
});

// Instance methods
FacultyAuth.prototype.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

FacultyAuth.prototype.isAccountLocked = function() {
  return this.isLocked && this.lockoutUntil && new Date() < this.lockoutUntil;
};

FacultyAuth.prototype.incrementFailedAttempts = async function() {
  const updates = { failedLoginAttempts: this.failedLoginAttempts + 1 };
  
  if (this.failedLoginAttempts + 1 >= this.maxFailedAttempts && !this.isLocked) {
    updates.isLocked = true;
    updates.lockoutUntil = new Date(Date.now() + this.lockoutDurationMinutes * 60 * 1000);
  }
  
  return await this.update(updates);
};

FacultyAuth.prototype.resetFailedAttempts = async function() {
  return await this.update({
    failedLoginAttempts: 0,
    isLocked: false,
    lockoutUntil: null
  });
};

FacultyAuth.prototype.updateLoginHistory = async function(ip) {
  const loginHistory = this.loginHistory || [];
  const newEntry = {
    timestamp: new Date(),
    ip: ip,
    success: true
  };
  
  // Keep only last 10 login records
  loginHistory.unshift(newEntry);
  if (loginHistory.length > 10) {
    loginHistory.pop();
  }
  
  return await this.update({
    lastLogin: new Date(),
    lastLoginIP: ip,
    loginHistory: loginHistory
  });
};

FacultyAuth.prototype.addAuditLogEntry = async function(action, details = {}) {
  const auditLog = this.auditLog || [];
  const newEntry = {
    timestamp: new Date(),
    action: action,
    details: details,
    ip: details.ip || null
  };
  
  // Keep only last 50 audit entries
  auditLog.unshift(newEntry);
  if (auditLog.length > 50) {
    auditLog.pop();
  }
  
  return await this.update({ auditLog: auditLog });
};

FacultyAuth.prototype.toJSON = function() {
  const values = Object.assign({}, this.get());
  delete values.password;
  delete values.tempPassword;
  delete values.resetPasswordToken;
  delete values.resetPasswordExpires;
  delete values.twoFactorSecret;
  delete values.sessionToken;
  delete values.refreshToken;
  delete values.securityQuestions;
  return values;
};

module.exports = FacultyAuth;