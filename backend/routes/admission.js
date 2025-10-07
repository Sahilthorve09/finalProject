const express = require('express');
const router = express.Router();

const admissionController = require('../controllers/admissionController');
const { authenticateToken, authorize } = require('../middleware/security');
const { body } = require('express-validator');
const { handleValidationErrors } = require('../middleware/validation');

// All routes require authentication
router.use(authenticateToken);

// Validation for student admission
const validateAdmission = [
  body('firstName')
    .notEmpty()
    .isLength({ min: 2, max: 50 })
    .withMessage('First name must be between 2 and 50 characters'),
  
  body('lastName')
    .notEmpty()
    .isLength({ min: 2, max: 50 })
    .withMessage('Last name must be between 2 and 50 characters'),
  
  body('universityId')
    .notEmpty()
    .isInt({ min: 1 })
    .withMessage('University ID is required and must be a valid number'),
  
  body('departmentId')
    .notEmpty()
    .isInt({ min: 1 })
    .withMessage('Department ID is required and must be a valid number'),
  
  body('year')
    .isInt({ min: 1, max: 4 })
    .withMessage('Year must be between 1 and 4'),
  
  body('personalEmail')
    .optional()
    .isEmail()
    .withMessage('Personal email must be valid'),
  
  body('phone')
    .optional()
    .isMobilePhone()
    .withMessage('Phone number must be valid'),
  
  body('dateOfBirth')
    .optional()
    .isDate()
    .withMessage('Date of birth must be a valid date'),
  
  body('scholarship')
    .optional()
    .isIn(['0', '25', '50', '75'])
    .withMessage('Scholarship must be 0%, 25%, 50%, or 75%'),
  
  handleValidationErrors
];

// Get admission options (departments, years)
router.get('/options', authorize('admin', 'faculty'), admissionController.getAdmissionOptions);

// Admit a new student (admin only)
router.post('/admit', authorize('admin'), validateAdmission, admissionController.admitStudent);

// Admit a new faculty (admin only)
router.post('/admit-faculty', authorize('admin'), admissionController.admitFaculty);

// Get all students with filters
router.get('/students', authorize('admin', 'faculty'), admissionController.getAllStudents);

// Get student statistics
router.get('/stats', authorize('admin', 'faculty'), admissionController.getStudentStats);

// Update student information
router.put('/students/:id', authorize('admin'), admissionController.updateStudent);

module.exports = router;
