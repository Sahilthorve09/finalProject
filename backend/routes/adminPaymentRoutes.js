const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const {
  getAllStudentsPaymentData,
  processCashPayment,
  getStudentPaymentHistory,
  generateAdminReceipt,
  getPaymentDashboardStats
} = require('../controllers/adminPaymentController');
const { authenticateToken } = require('../middleware/security');
const router = express.Router();

// Middleware to check if user is admin
const requireAdmin = (req, res, next) => {
  if (req.user.userType !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin privileges required.'
    });
  }
  next();
};

// Validation middleware
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};

// Get payment dashboard statistics
router.get('/dashboard/stats',
  authenticateToken,
  requireAdmin,
  getPaymentDashboardStats
);

// Get all students with payment data (with search and filtering)
router.get('/students',
  authenticateToken,
  requireAdmin,
  [
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100'),
    query('search')
      .optional()
      .isString()
      .withMessage('Search must be a string'),
    query('department')
      .optional()
      .isString()
      .withMessage('Department must be a string'),
    query('paymentStatus')
      .optional()
      .isIn(['paid', 'pending', 'partial'])
      .withMessage('Payment status must be paid, pending, or partial'),
    query('sortBy')
      .optional()
      .isIn(['firstName', 'lastName', 'studentId', 'department', 'paidAmount', 'pendingAmount', 'createdAt'])
      .withMessage('Invalid sort field'),
    query('sortOrder')
      .optional()
      .isIn(['ASC', 'DESC'])
      .withMessage('Sort order must be ASC or DESC')
  ],
  handleValidationErrors,
  getAllStudentsPaymentData
);

// Get specific student payment history
router.get('/students/:studentId/history',
  authenticateToken,
  requireAdmin,
  [
    param('studentId')
      .isInt({ min: 1 })
      .withMessage('Student ID must be a positive integer'),
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 50 })
      .withMessage('Limit must be between 1 and 50')
  ],
  handleValidationErrors,
  getStudentPaymentHistory
);

// Process cash payment
router.post('/cash-payment',
  authenticateToken,
  requireAdmin,
  [
    body('studentId')
      .isInt({ min: 1 })
      .withMessage('Student ID must be a positive integer'),
    body('amount')
      .isFloat({ min: 0.01 })
      .withMessage('Amount must be a positive number'),
    body('paymentType')
      .optional()
      .isIn(['Tuition Fee', 'Hostel Fee', 'Exam Fee', 'Library Fee', 'Lab Fee', 'Other'])
      .withMessage('Invalid payment type'),
    body('description')
      .optional()
      .isString()
      .isLength({ max: 500 })
      .withMessage('Description must be a string with max 500 characters')
  ],
  handleValidationErrors,
  processCashPayment
);

// Generate admin receipt
router.post('/receipt',
  authenticateToken,
  requireAdmin,
  [
    body('receiptNumber')
      .isString()
      .notEmpty()
      .withMessage('Receipt number is required'),
    body('studentId')
      .isString()
      .notEmpty()
      .withMessage('Student ID is required'),
    body('studentName')
      .isString()
      .notEmpty()
      .withMessage('Student name is required'),
    body('department')
      .isString()
      .notEmpty()
      .withMessage('Department is required'),
    body('amount')
      .isNumeric()
      .withMessage('Amount must be numeric'),
    body('paymentMethod')
      .isString()
      .notEmpty()
      .withMessage('Payment method is required'),
    body('transactionId')
      .isString()
      .notEmpty()
      .withMessage('Transaction ID is required'),
    body('date')
      .isString()
      .notEmpty()
      .withMessage('Date is required'),
    body('time')
      .isString()
      .notEmpty()
      .withMessage('Time is required'),
    body('totalFees')
      .isNumeric()
      .withMessage('Total fees must be numeric'),
    body('paidAmount')
      .isNumeric()
      .withMessage('Paid amount must be numeric'),
    body('pendingAmount')
      .isNumeric()
      .withMessage('Pending amount must be numeric')
  ],
  handleValidationErrors,
  generateAdminReceipt
);

module.exports = router;
