const jwt = require('jsonwebtoken');
const { User } = require('../models');

/**
 * Faculty Authentication Middleware
 * Handles JWT token verification for faculty users
 */

const authenticateFacultyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ 
        error: 'Access token required',
        code: 'NO_TOKEN' 
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Get faculty from users table using the userId or id from token
    const userId = decoded.userId || decoded.id;
    const facultyUser = await User.findOne({
      where: { 
        id: userId, 
        userType: 'faculty' 
      }
    });

    if (!facultyUser || !facultyUser.isActive) {
      return res.status(401).json({ 
        error: 'Faculty not found or inactive',
        code: 'INVALID_FACULTY' 
      });
    }

    // Check if account is locked
    if (facultyUser.isAccountLocked && facultyUser.isAccountLocked()) {
      await facultyUser.addAuditLogEntry('ACCESS_ATTEMPT_LOCKED', { 
        ip: req.ip || req.connection.remoteAddress 
      });
      return res.status(423).json({
        error: 'Account is temporarily locked',
        code: 'ACCOUNT_LOCKED',
        lockoutUntil: facultyUser.lockoutUntil
      });
    }

    // Check if session token matches (additional security)
    if (facultyUser.sessionToken && facultyUser.sessionToken !== token) {
      await facultyUser.addAuditLogEntry('INVALID_SESSION_TOKEN', { 
        ip: req.ip || req.connection.remoteAddress 
      });
      return res.status(401).json({
        error: 'Session expired or invalid',
        code: 'INVALID_SESSION'
      });
    }

    // Check token expiry
    if (facultyUser.sessionExpires && new Date() > facultyUser.sessionExpires) {
      await facultyUser.addAuditLogEntry('SESSION_EXPIRED', { 
        ip: req.ip || req.connection.remoteAddress 
      });
      return res.status(401).json({
        error: 'Session expired',
        code: 'SESSION_EXPIRED'
      });
    }

    req.user = facultyUser; // Set the faculty user object
    req.facultyAuth = facultyUser; // Also set for backward compatibility
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        error: 'Token expired',
        code: 'TOKEN_EXPIRED' 
      });
    }
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ 
        error: 'Invalid token',
        code: 'INVALID_TOKEN' 
      });
    }
    
    console.error('Faculty authentication error:', error);
    return res.status(500).json({ 
      error: 'Authentication failed',
      code: 'AUTH_ERROR' 
    });
  }
};

/**
 * Faculty role-based authorization middleware
 */
const authorizeFaculty = (...roles) => {
  return (req, res, next) => {
    if (!req.facultyAuth) {
      return res.status(401).json({ 
        error: 'Faculty authentication required',
        code: 'NO_FACULTY_AUTH' 
      });
    }

    if (!roles.includes(req.facultyAuth.facultyRole)) {
      return res.status(403).json({ 
        error: 'Insufficient faculty permissions',
        code: 'FORBIDDEN',
        requiredRoles: roles,
        facultyRole: req.facultyAuth.facultyRole
      });
    }

    next();
  };
};

/**
 * Check if faculty can manage other faculty
 */
const requireFacultyManagement = (req, res, next) => {
  if (!req.facultyAuth) {
    return res.status(401).json({ 
      error: 'Faculty authentication required',
      code: 'NO_FACULTY_AUTH' 
    });
  }

  if (!req.facultyAuth.canManageFaculty) {
    return res.status(403).json({ 
      error: 'Faculty management permissions required',
      code: 'FORBIDDEN',
      message: 'Only principals and HODs can manage faculty'
    });
  }

  next();
};

/**
 * Department access middleware - checks if faculty can access specific department
 */
const requireDepartmentAccess = (req, res, next) => {
  if (!req.facultyAuth) {
    return res.status(401).json({ 
      error: 'Faculty authentication required',
      code: 'NO_FACULTY_AUTH' 
    });
  }

  // Principals can access all departments
  if (req.facultyAuth.facultyRole === 'principal') {
    return next();
  }

  // Get department ID from request params or body
  const departmentId = req.params.departmentId || req.body.departmentId;
  
  if (!departmentId) {
    return res.status(400).json({
      error: 'Department ID required',
      code: 'MISSING_DEPARTMENT_ID'
    });
  }

  // Check if faculty belongs to the department or has assigned access
  const hasAccess = req.facultyAuth.departmentId === parseInt(departmentId) ||
    (req.facultyAuth.assignedDepartments && 
     req.facultyAuth.assignedDepartments.includes(parseInt(departmentId)));

  if (!hasAccess) {
    return res.status(403).json({
      error: 'Department access denied',
      code: 'DEPARTMENT_ACCESS_DENIED',
      message: 'Faculty can only access their assigned departments'
    });
  }

  next();
};

module.exports = {
  authenticateFacultyToken,
  authorizeFaculty,
  requireFacultyManagement,
  requireDepartmentAccess,
  // Aliases for backward compatibility
  auth: authenticateFacultyToken,
  authenticate: authenticateFacultyToken
};