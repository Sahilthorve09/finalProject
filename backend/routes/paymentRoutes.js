const express = require('express');
const { body, validationResult } = require('express-validator');
const { processPayment, generateReceipt, getPaymentHistory } = require('../controllers/paymentController');
const { authenticateToken } = require('../middleware/security');
const router = express.Router();

// Get payment history and current fee status
router.get('/history', authenticateToken, getPaymentHistory);

// Process payment
router.post('/process', 
  authenticateToken,
  [
    body('amount')
      .isFloat({ min: 0.01 })
      .withMessage('Amount must be a positive number'),
    body('paymentMethod')
      .optional()
      .isIn(['Online', 'Card', 'UPI', 'Net Banking', 'Cash'])
      .withMessage('Invalid payment method'),
    body('transactionId')
      .optional()
      .isString()
      .withMessage('Transaction ID must be a string')
  ],
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }
    next();
  },
  processPayment
);

// Generate PDF receipt
router.post('/receipt', authenticateToken, generateReceipt);

module.exports = router;
