const { body, validationResult } = require('express-validator');

// Middleware to handle validation results
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      code: 'VALIDATION_ERROR',
      details: errors.array().map(error => ({
        field: error.path,
        message: error.msg,
        value: error.value
      }))
    });
  }
  next();
};

// University code mapping for validation
const UNIVERSITY_CODES = {
  'ADM001': 'admin', 
  'ADMIN': 'admin',
  'FAC001': 'faculty', 
  'FAC002': 'faculty',
  'STU001': 'student', 
  'STU002': 'student', 
  'DEMO': 'student'
};

// Validation rules for user registration
const validateRegister = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  
  body('password')
    .isLength({ min: 5, max: 100 })
    .withMessage('Password must be between 5 and 100 characters long'),
  
  body('universityCode')
    .optional()
    .isLength({ min: 2, max: 10 })
    .withMessage('University code must be between 2 and 10 characters')
    .custom((value) => {
      if (value && !UNIVERSITY_CODES[value.toUpperCase()]) {
        throw new Error('Invalid university code');
      }
      return true;
    }),
  
  body('firstName')
    .optional()
    .isLength({ min: 1, max: 50 })
    .withMessage('First name must be between 1 and 50 characters'),
  
  body('lastName')
    .optional()
    .isLength({ min: 1, max: 50 })
    .withMessage('Last name must be between 1 and 50 characters'),
  
  handleValidationErrors
];

// Validation rules for user login
const validateLogin = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
  
  handleValidationErrors
];

// Validation rules for updating user profile
const validateUpdateProfile = [
  body('email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  
  body('firstName')
    .optional()
    .isLength({ min: 1, max: 50 })
    .withMessage('First name must be between 1 and 50 characters'),
  
  body('lastName')
    .optional()
    .isLength({ min: 1, max: 50 })
    .withMessage('Last name must be between 1 and 50 characters'),
  
  body('userType')
    .optional()
    .isIn(['admin', 'faculty', 'student'])
    .withMessage('User type must be admin, faculty, or student'),
  
  handleValidationErrors
];

// Validation rules for changing password
const validateChangePassword = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  
  body('newPassword')
    .isLength({ min: 5, max: 100 })
    .withMessage('New password must be between 5 and 100 characters long'),
  
  body('confirmPassword')
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('Password confirmation does not match');
      }
      return true;
    }),
  
  handleValidationErrors
];

module.exports = {
  validateRegister,
  validateLogin,
  validateUpdateProfile,
  validateChangePassword,
  handleValidationErrors,
  UNIVERSITY_CODES,
};
