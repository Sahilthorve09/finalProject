const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');
const { sequelize } = require('../config/database');

const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true,
    },
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      len: [6, 100],
    },
  },
  userType: {
    type: DataTypes.ENUM('admin', 'faculty', 'student'),
    allowNull: false,
    defaultValue: 'student',
  },
  facultyRole: {
    type: DataTypes.ENUM('principal', 'hod', 'faculty'),
    allowNull: true,
    comment: 'Faculty hierarchy: principal (one per system), hod (one per department), faculty (regular)'
  },
  universityCode: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  firstName: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  lastName: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  universityId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'universities',
      key: 'id'
    },
    comment: 'Reference to University'
  },
  departmentId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'departments',
      key: 'id'
    },
    comment: 'Reference to Department'
  },
  department: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Legacy department name - use departmentId for new implementations'
  },
  year: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  rollNumber: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  employeeId: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Auto-generated for faculty (e.g., CSE-24-001) or PRN for principal'
  },
  studentId: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  admissionDate: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  scholarship: {
    type: DataTypes.ENUM('0', '25', '50', '75'),
    allowNull: true,
    defaultValue: '0',
    comment: 'Scholarship percentage'
  },
  totalFees: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    defaultValue: 0.00,
    comment: 'Total fees for the course'
  },
  payableFees: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    defaultValue: 0.00,
    comment: 'Fees after scholarship deduction'
  },
  paidAmount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    defaultValue: 0.00,
    comment: 'Total amount paid by student'
  },
  lastPaymentDate: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Date of last payment'
  },
  lastPaymentAmount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    comment: 'Amount of last payment'
  },
  semester: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: {
      min: 1,
      max: 8
    },
    comment: 'Current semester'
  },
  hasBacklog: {
    type: DataTypes.ENUM('yes', 'no'),
    allowNull: true,
    defaultValue: 'no',
    comment: 'Whether student has backlogs'
  },
  backlogSubjects: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'List of backlog subjects'
  },
  dateOfBirth: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Student date of birth'
  },
  gender: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Gender of the user (male, female, other)'
  },
  personalNumber: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Personal phone number'
  },
  parentNumber: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Parent phone number'
  },
  address: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Student address'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  lastLogin: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  resetPasswordToken: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  resetPasswordExpires: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  tempPassword: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Temporary password for first login (faculty)'
  },
  mustChangePassword: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Force password change on next login'
  },
  assignedDepartments: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Array of department IDs this faculty can access (for HOD/Principal)'
  },
  canManageFaculty: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Can create/manage faculty accounts (Principal/HOD)'
  },
  // Enhanced Faculty Authentication Fields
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
    type: DataTypes.STRING(512),
    allowNull: true,
    comment: 'Current active session token'
  },
  sessionExpires: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Session expiry timestamp'
  },
  refreshToken: {
    type: DataTypes.STRING(512),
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
    comment: 'User-specific permissions and access rights'
  },
  skills: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Array of { name, level(1-5), lastVerifiedAt } for placement filtering'
  },
  expectedGraduationYear: {
    type: DataTypes.VIRTUAL,
    get() {
      if (!this.year || this.userType !== 'student') {
        return null;
      }
      const currentAcademicYear = new Date().getFullYear();
      const studentYear = parseInt(this.year);
      const yearsRemaining = Math.max(1, 5 - studentYear);
      return currentAcademicYear + yearsRemaining;
    }
  },
  securityQuestions: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'User-specific permissions and access rights'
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
  hooks: {
    beforeCreate: async (user) => {
      if (user.password) {
        const salt = await bcrypt.genSalt(12);
        user.password = await bcrypt.hash(user.password, salt);
      }
    },
    beforeUpdate: async (user) => {
      if (user.changed('password')) {
        const salt = await bcrypt.genSalt(12);
        user.password = await bcrypt.hash(user.password, salt);
      }
    },
  },
  indexes: [
    {
      unique: true,
      fields: ['email']
    },
    {
      fields: ['user_type']
    },
    {
      fields: ['faculty_role', 'department_id']
    }
  ]
});

// Instance methods
User.prototype.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Enhanced authentication methods for faculty
User.prototype.isAccountLocked = function() {
  return this.isLocked && this.lockoutUntil && new Date() < this.lockoutUntil;
};

User.prototype.incrementFailedAttempts = async function() {
  const updates = { failedLoginAttempts: this.failedLoginAttempts + 1 };
  
  if (this.failedLoginAttempts + 1 >= this.maxFailedAttempts && !this.isLocked) {
    updates.isLocked = true;
    updates.lockoutUntil = new Date(Date.now() + this.lockoutDurationMinutes * 60 * 1000);
  }
  
  return await this.update(updates);
};

User.prototype.resetFailedAttempts = async function() {
  return await this.update({
    failedLoginAttempts: 0,
    isLocked: false,
    lockoutUntil: null
  });
};

User.prototype.updateLoginHistory = async function(ip) {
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

User.prototype.addAuditLogEntry = async function(action, details = {}) {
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

// Calculate expected graduation year based on current academic year and student's year
User.prototype.getExpectedGraduationYear = function() {
  if (!this.year || this.userType !== 'student') {
    return null;
  }
  
  const currentAcademicYear = new Date().getFullYear();
  const studentYear = parseInt(this.year);
  
  // For a 4-year program:
  // Year 4 students graduate next year (2025 -> 2026)
  // Year 3 students graduate in 2 years (2025 -> 2027)
  // Year 2 students graduate in 3 years (2025 -> 2028) 
  // Year 1 students graduate in 4 years (2025 -> 2029)
  const yearsRemaining = Math.max(1, 5 - studentYear);
  return currentAcademicYear + yearsRemaining;
};

User.prototype.toJSON = function() {
  const values = Object.assign({}, this.get());
  delete values.password;
  delete values.resetPasswordToken;
  delete values.resetPasswordExpires;
  delete values.twoFactorSecret;
  delete values.sessionToken;
  delete values.refreshToken;
  delete values.securityQuestions;
  
  // Virtual fields are automatically included by Sequelize's get() method
  // so expectedGraduationYear should already be present for students
  
  return values;
};

module.exports = User;
