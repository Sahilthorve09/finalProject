const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { User } = require('../models');

// Generate JWT tokens
const generateTokens = (user) => {
  const payload = {
    userId: user.id, // Standard field for compatibility
    id: user.id,
    email: user.email,
    employeeId: user.employeeId,
    facultyRole: user.facultyRole,
    universityId: user.universityId,
    departmentId: user.departmentId,
    permissions: user.permissions,
    canManageFaculty: user.canManageFaculty,
    userType: user.userType
  };

  const accessToken = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '24h'
  });

  const refreshToken = jwt.sign(
    { id: user.id, userId: user.id },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: '7d' }
  );

  return { accessToken, refreshToken };
};

// Faculty login with enhanced security
const facultyLogin = async (req, res) => {
  try {
    const { email, employeeId, password } = req.body;
    const clientIP = req.ip || req.connection.remoteAddress;

    // Validate input
    if (!password || (!email && !employeeId)) {
      return res.status(400).json({
        error: 'Email/Employee ID and password are required',
        code: 'VALIDATION_ERROR'
      });
    }

    // Find faculty by email or employee ID
    const whereClause = email 
      ? { email, userType: 'faculty' } 
      : { employeeId, userType: 'faculty' };
    const facultyUser = await User.findOne({
      where: whereClause
    });

    if (!facultyUser) {
      return res.status(401).json({
        error: 'Invalid credentials',
        code: 'INVALID_CREDENTIALS'
      });
    }

    // Check if account is locked
    if (facultyUser.isAccountLocked()) {
      await facultyUser.addAuditLogEntry('LOGIN_ATTEMPT_LOCKED', { ip: clientIP });
      return res.status(423).json({
        error: 'Account is temporarily locked due to multiple failed attempts',
        code: 'ACCOUNT_LOCKED',
        lockoutUntil: facultyUser.lockoutUntil
      });
    }

    // Check if account is active
    if (!facultyUser.isActive) {
      await facultyUser.addAuditLogEntry('LOGIN_ATTEMPT_INACTIVE', { ip: clientIP });
      return res.status(401).json({
        error: 'Account is inactive',
        code: 'ACCOUNT_INACTIVE'
      });
    }

    // Verify password
    const isPasswordValid = await facultyUser.comparePassword(password);

    if (!isPasswordValid) {
      // Increment failed attempts
      await facultyUser.incrementFailedAttempts();
      await facultyUser.update({
        lastFailedLogin: new Date(),
        lastFailedLoginIP: clientIP
      });
      await facultyUser.addAuditLogEntry('FAILED_LOGIN', { ip: clientIP, reason: 'invalid_password' });

      return res.status(401).json({
        error: 'Invalid credentials',
        code: 'INVALID_CREDENTIALS',
        attemptsRemaining: Math.max(0, facultyUser.maxFailedAttempts - facultyUser.failedLoginAttempts - 1)
      });
    }

    // Reset failed attempts on successful password verification
    await facultyUser.resetFailedAttempts();

    // Generate tokens
    const { accessToken, refreshToken } = generateTokens(facultyUser);

    // Calculate token expiry times
    const accessTokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    const refreshTokenExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    // Update session info
    await facultyUser.update({
      sessionToken: accessToken,
      sessionExpires: accessTokenExpiry,
      refreshToken: refreshToken,
      refreshTokenExpires: refreshTokenExpiry
    });

    // Update login history
    await facultyUser.updateLoginHistory(clientIP);
    await facultyUser.addAuditLogEntry('SUCCESSFUL_LOGIN', { ip: clientIP });

    // Prepare response
    const responseData = {
      facultyId: facultyUser.id, // Use user ID as faculty ID
      email: facultyUser.email,
      employeeId: facultyUser.employeeId,
      facultyRole: facultyUser.facultyRole,
      universityId: facultyUser.universityId,
      departmentId: facultyUser.departmentId,
      mustChangePassword: facultyUser.mustChangePassword,
      canManageFaculty: facultyUser.canManageFaculty,
      assignedDepartments: facultyUser.assignedDepartments,
      permissions: facultyUser.permissions,
      lastLogin: facultyUser.lastLogin,
      twoFactorEnabled: facultyUser.twoFactorEnabled,
      firstName: facultyUser.firstName,
      lastName: facultyUser.lastName
    };

    res.json({
      message: 'Login successful',
      faculty: responseData,
      accessToken,
      token: accessToken, // alias for compatibility with generic auth client
      refreshToken,
      tokenExpiry: accessTokenExpiry,
      mustChangePassword: facultyUser.mustChangePassword
    });

  } catch (error) {
    console.error('Faculty login error:', error);
    res.status(500).json({
      error: 'Login failed',
      code: 'LOGIN_ERROR'
    });
  }
};

// Change password (first login or regular change)
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const currentUserId = req.user?.id;

    if (!currentUserId) {
      return res.status(401).json({
        error: 'Authentication required',
        code: 'AUTH_REQUIRED'
      });
    }

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({
        error: 'New password must be at least 6 characters long',
        code: 'VALIDATION_ERROR'
      });
    }

    const facultyUser = await User.findOne({
      where: { id: currentUserId, userType: 'faculty' }
    });
    if (!facultyUser) {
      return res.status(404).json({
        error: 'Faculty not found',
        code: 'FACULTY_NOT_FOUND'
      });
    }

    // Always require current password and verify against stored hash
    if (!currentPassword) {
      return res.status(400).json({
        error: 'Current password is required',
        code: 'VALIDATION_ERROR'
      });
    }

    const isCurrentPasswordValid = await facultyUser.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      await facultyUser.addAuditLogEntry('FAILED_PASSWORD_CHANGE', { reason: 'invalid_current_password' });
      return res.status(401).json({
        error: 'Current password is incorrect',
        code: 'INVALID_CURRENT_PASSWORD'
      });
    }

    // Check if new password is different from current
    const isSamePassword = await bcrypt.compare(newPassword, facultyUser.password);
    if (isSamePassword) {
      return res.status(400).json({
        error: 'New password must be different from current password',
        code: 'SAME_PASSWORD'
      });
    }

    // Update password (model hook will hash)
    await facultyUser.update({
      password: newPassword,
      tempPassword: null,
      mustChangePassword: false,
      passwordChangedAt: new Date()
    });

    await facultyUser.addAuditLogEntry('PASSWORD_CHANGED');

    res.json({
      message: 'Password changed successfully'
    });

  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      error: 'Failed to change password',
      code: 'PASSWORD_CHANGE_ERROR'
    });
  }
};

// Logout
const facultyLogout = async (req, res) => {
  try {
    const currentUserId = req.user?.id;

    if (currentUserId) {
      const facultyUser = await User.findOne({ where: { id: currentUserId, userType: 'faculty' } });
      if (facultyUser) {
        await facultyUser.update({
          sessionToken: null,
          sessionExpires: null,
          refreshToken: null,
          refreshTokenExpires: null
        });
        
        await facultyUser.addAuditLogEntry('LOGOUT');
      }
    }

    res.json({
      message: 'Logout successful'
    });

  } catch (error) {
    console.error('Faculty logout error:', error);
    res.status(500).json({
      error: 'Logout failed',
      code: 'LOGOUT_ERROR'
    });
  }
};

// Refresh token
const refreshToken = async (req, res) => {
  try {
    const { refreshToken: clientRefreshToken } = req.body;

    if (!clientRefreshToken) {
      return res.status(401).json({
        error: 'Refresh token is required',
        code: 'REFRESH_TOKEN_REQUIRED'
      });
    }

    // Verify refresh token
    let decoded;
    try {
      decoded = jwt.verify(clientRefreshToken, process.env.JWT_REFRESH_SECRET);
    } catch (error) {
      return res.status(401).json({
        error: 'Invalid refresh token',
        code: 'INVALID_REFRESH_TOKEN'
      });
    }

    // Find faculty user by decoded id and verify token matches stored refresh token
    const facultyUser = await User.findOne({ where: { id: decoded.id, userType: 'faculty' } });
    if (!facultyUser || facultyUser.refreshToken !== clientRefreshToken) {
      return res.status(401).json({
        error: 'Invalid refresh token',
        code: 'INVALID_REFRESH_TOKEN'
      });
    }

    // Check if refresh token has expired
    if (facultyUser.refreshTokenExpires && new Date() > facultyUser.refreshTokenExpires) {
      return res.status(401).json({
        error: 'Refresh token expired',
        code: 'REFRESH_TOKEN_EXPIRED'
      });
    }

    // Generate new tokens
    const tokens = generateTokens(facultyUser);
    const newAccessExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const newRefreshExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    // Update tokens in database
    await facultyUser.update({
      sessionToken: tokens.accessToken,
      sessionExpires: newAccessExpiry,
      refreshToken: tokens.refreshToken,
      refreshTokenExpires: newRefreshExpiry
    });

    await facultyUser.addAuditLogEntry('TOKEN_REFRESHED');

    res.json({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      tokenExpiry: newAccessExpiry
    });

  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(500).json({
      error: 'Token refresh failed',
      code: 'TOKEN_REFRESH_ERROR'
    });
  }
};

// Get faculty auth profile
const getFacultyProfile = async (req, res) => {
  try {
    const facultyUserId = req.user?.id;

    const facultyUser = await User.findOne({
      where: { id: facultyUserId, userType: 'faculty' }
    });
    if (!facultyUser) {
      return res.status(404).json({
        error: 'Faculty not found',
        code: 'FACULTY_NOT_FOUND'
      });
    }

    res.json({
      faculty: facultyUser.toJSON()
    });

  } catch (error) {
    console.error('Get faculty profile error:', error);
    res.status(500).json({
      error: 'Failed to fetch profile',
      code: 'PROFILE_FETCH_ERROR'
    });
  }
};

// Unlock faculty account (Admin/Principal/HOD only)
const unlockFacultyAccount = async (req, res) => {
  try {
    const { facultyId } = req.params;
    const currentUser = req.user;

    // Check permissions
    if (currentUser.userType !== 'admin' && 
        !(currentUser.userType === 'faculty' && ['principal', 'hod'].includes(currentUser.facultyRole))) {
      return res.status(403).json({
        error: 'Insufficient permissions',
        code: 'FORBIDDEN'
      });
    }

    const facultyUser = await User.findOne({ where: { id: facultyId, userType: 'faculty' } });

    if (!facultyUser) {
      return res.status(404).json({
        error: 'Faculty not found',
        code: 'FACULTY_NOT_FOUND'
      });
    }

    await facultyUser.resetFailedAttempts();
    await facultyUser.addAuditLogEntry('ACCOUNT_UNLOCKED_BY_ADMIN', { 
      adminId: currentUser.id,
      adminEmail: currentUser.email 
    });

    res.json({
      message: 'Faculty account unlocked successfully'
    });

  } catch (error) {
    console.error('Unlock faculty account error:', error);
    res.status(500).json({
      error: 'Failed to unlock account',
      code: 'UNLOCK_ERROR'
    });
  }
};

// Get faculty security info (for admins)
const getFacultySecurityInfo = async (req, res) => {
  try {
    const { facultyId } = req.params;
    const currentUser = req.user;

    // Check permissions
    if (currentUser.userType !== 'admin' && 
        !(currentUser.userType === 'faculty' && currentUser.facultyRole === 'principal')) {
      return res.status(403).json({
        error: 'Insufficient permissions',
        code: 'FORBIDDEN'
      });
    }

    const facultyUser = await User.findOne({
      where: { id: facultyId, userType: 'faculty' },
      attributes: [
        'id', 'email', 'employeeId', 'facultyRole', 'isActive', 'isLocked', 'lockoutUntil',
        'failedLoginAttempts', 'lastLogin', 'lastLoginIP', 'lastFailedLogin', 'lastFailedLoginIP',
        'passwordChangedAt', 'loginHistory', 'auditLog', 'twoFactorEnabled'
      ]
    });

    if (!facultyUser) {
      return res.status(404).json({
        error: 'Faculty not found',
        code: 'FACULTY_NOT_FOUND'
      });
    }

    res.json({
      securityInfo: facultyUser
    });

  } catch (error) {
    console.error('Get faculty security info error:', error);
    res.status(500).json({
      error: 'Failed to fetch security info',
      code: 'SECURITY_INFO_ERROR'
    });
  }
};

module.exports = {
  facultyLogin,
  changePassword,
  facultyLogout,
  refreshToken,
  getFacultyProfile,
  unlockFacultyAccount,
  getFacultySecurityInfo
};