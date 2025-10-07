const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');

const {
  facultyLogin,
  changePassword,
  facultyLogout,
  refreshToken,
  getFacultyProfile,
  unlockFacultyAccount,
  getFacultySecurityInfo
} = require('../controllers/facultyAuthController');

const { authenticateFacultyToken: auth } = require('../middleware/facultyAuth');

// Rate limiting for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per window per IP
  message: {
    error: 'Too many login attempts, please try again later',
    code: 'RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const passwordChangeLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // 3 password changes per hour per IP
  message: {
    error: 'Too many password change attempts, please try again later',
    code: 'PASSWORD_CHANGE_RATE_LIMIT'
  }
});

// Validation middleware
const validateLogin = [
  body('password')
    .isLength({ min: 1 })
    .withMessage('Password is required'),
  body('email')
    .optional()
    .isEmail()
    .withMessage('Invalid email format'),
  body('employeeId')
    .optional()
    .isLength({ min: 1 })
    .withMessage('Employee ID cannot be empty'),
  // Ensure either email or employeeId is provided
  body().custom((value, { req }) => {
    if (!req.body.email && !req.body.employeeId) {
      throw new Error('Either email or employee ID is required');
    }
    return true;
  })
];

const validatePasswordChange = [
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('New password must contain at least one lowercase letter, one uppercase letter, and one number'),
  body('currentPassword')
    .optional()
    .isLength({ min: 1 })
    .withMessage('Current password is required')
];

const validateRefreshToken = [
  body('refreshToken')
    .isLength({ min: 1 })
    .withMessage('Refresh token is required')
];

// Handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      code: 'VALIDATION_ERROR',
      details: errors.array()
    });
  }
  next();
};

// Public routes

// Faculty login
router.post('/login', 
  authLimiter, 
  validateLogin, 
  handleValidationErrors, 
  facultyLogin
);

// Refresh token
router.post('/refresh-token', 
  validateRefreshToken, 
  handleValidationErrors, 
  refreshToken
);

// Protected routes (require authentication)

// Faculty logout
router.post('/logout', auth, facultyLogout);

// Change password
router.post('/change-password', 
  auth, 
  passwordChangeLimiter,
  validatePasswordChange, 
  handleValidationErrors, 
  changePassword
);

// Get faculty profile
router.get('/profile', auth, getFacultyProfile);

// Admin/Management routes (require elevated permissions)

// Unlock faculty account (Admin/Principal/HOD only)
router.post('/unlock/:facultyId', auth, unlockFacultyAccount);

// Get faculty security info (Admin/Principal only)
router.get('/security/:facultyId', auth, getFacultySecurityInfo);

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    message: 'Faculty Auth Health Check Working!',
    timestamp: new Date().toISOString()
  });
});

// Simple test endpoint
router.get('/test', (req, res) => {
  res.json({ message: 'Faculty Auth Test Route Working!' });
});

// Error handling middleware for this router
router.use((error, req, res, next) => {
  console.error('Faculty Auth Route Error:', error);
  
  // Handle specific error types
  if (error.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Validation failed',
      code: 'VALIDATION_ERROR',
      details: error.message
    });
  }
  
  if (error.name === 'JsonWebTokenError') {
    return res.status(401).json({
      error: 'Invalid token',
      code: 'INVALID_TOKEN'
    });
  }
  
  if (error.name === 'TokenExpiredError') {
    return res.status(401).json({
      error: 'Token expired',
      code: 'TOKEN_EXPIRED'
    });
  }
  
  // Generic error response
  res.status(500).json({
    error: 'Internal server error',
    code: 'INTERNAL_ERROR',
    ...(process.env.NODE_ENV === 'development' && { details: error.message })
  });
});

module.exports = router;