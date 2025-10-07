const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Payment = sequelize.define('Payment', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  studentId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'student_id',
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'Reference to User (Student)'
  },
  receiptNumber: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    field: 'receipt_number',
    comment: 'Unique receipt number'
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      min: 0.01
    },
    comment: 'Payment amount'
  },
  paymentMethod: {
    type: DataTypes.ENUM('Online', 'Card', 'UPI', 'Net Banking', 'Cash', 'Cheque', 'DD'),
    allowNull: false,
    defaultValue: 'Online',
    field: 'payment_method',
    comment: 'Method of payment'
  },
  transactionId: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'transaction_id',
    comment: 'Transaction ID from payment gateway'
  },
  paymentType: {
    type: DataTypes.ENUM('Tuition Fee', 'Hostel Fee', 'Exam Fee', 'Library Fee', 'Lab Fee', 'Other'),
    allowNull: false,
    defaultValue: 'Tuition Fee',
    field: 'payment_type',
    comment: 'Type of fee payment'
  },
  paymentStatus: {
    type: DataTypes.ENUM('Pending', 'Completed', 'Failed', 'Refunded', 'Cancelled'),
    allowNull: false,
    defaultValue: 'Completed',
    field: 'payment_status',
    comment: 'Status of payment'
  },
  paymentDate: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
    field: 'payment_date',
    comment: 'Date and time of payment'
  },
  dueDate: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'due_date',
    comment: 'Due date for this payment (if applicable)'
  },
  semester: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: {
      min: 1,
      max: 8
    },
    comment: 'Semester for which payment is made'
  },
  academicYear: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'academic_year',
    comment: 'Academic year (e.g., 2023-24)'
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Additional description or notes'
  },
  lateFee: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    defaultValue: 0.00,
    field: 'late_fee',
    comment: 'Late fee charged (if applicable)'
  },
  discount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    defaultValue: 0.00,
    comment: 'Discount applied'
  },
  netAmount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    field: 'net_amount',
    comment: 'Net amount after discount and late fee'
  },
  // Payment gateway specific fields
  gatewayTransactionId: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'gateway_transaction_id',
    comment: 'Gateway specific transaction ID'
  },
  gatewayResponse: {
    type: DataTypes.JSONB,
    allowNull: true,
    field: 'gateway_response',
    comment: 'Full response from payment gateway'
  },
  // For manual payments
  collectedBy: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'collected_by',
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'User who collected manual payment (admin/staff)'
  },
  bankReference: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'bank_reference',
    comment: 'Bank reference number (for offline payments)'
  },
  chequeNumber: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'cheque_number',
    comment: 'Cheque number (for cheque payments)'
  },
  chequeBankName: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'cheque_bank_name',
    comment: 'Bank name (for cheque payments)'
  },
  chequeDate: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'cheque_date',
    comment: 'Cheque date (for cheque payments)'
  },
  // Refund related fields
  refundAmount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    defaultValue: 0.00,
    field: 'refund_amount',
    comment: 'Refunded amount'
  },
  refundDate: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'refund_date',
    comment: 'Date of refund'
  },
  refundReason: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'refund_reason',
    comment: 'Reason for refund'
  },
  refundBy: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'refund_by',
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'User who processed refund'
  },
  // Verification and approval
  isVerified: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'is_verified',
    comment: 'Whether payment is verified'
  },
  verifiedBy: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'verified_by',
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'User who verified payment'
  },
  verificationDate: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'verification_date',
    comment: 'Date of verification'
  },
  // Metadata
  ipAddress: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'ip_address',
    comment: 'IP address of payment initiator'
  },
  userAgent: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'user_agent',
    comment: 'User agent of payment initiator'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'is_active',
    comment: 'Whether payment record is active'
  }
}, {
  indexes: [
    {
      fields: ['student_id']
    },
    {
      fields: ['payment_date']
    },
    {
      fields: ['payment_status']
    },
    {
      fields: ['academic_year']
    },
    {
      fields: ['semester']
    }
  ],
  hooks: {
    beforeCreate: async (payment) => {
      // Generate receipt number if not provided
      if (!payment.receiptNumber) {
        const timestamp = Date.now();
        payment.receiptNumber = `RCP-${timestamp}`;
      }
      
      // Calculate net amount
      payment.netAmount = parseFloat(payment.amount) + parseFloat(payment.lateFee || 0) - parseFloat(payment.discount || 0);
      
      // Set current academic year if not provided
      if (!payment.academicYear) {
        const currentYear = new Date().getFullYear();
        const currentMonth = new Date().getMonth();
        if (currentMonth >= 3) { // April to March academic year
          payment.academicYear = `${currentYear}-${(currentYear + 1).toString().substr(-2)}`;
        } else {
          payment.academicYear = `${currentYear - 1}-${currentYear.toString().substr(-2)}`;
        }
      }
    },
    beforeUpdate: async (payment) => {
      // Recalculate net amount if amount, lateFee, or discount changed
      if (payment.changed('amount') || payment.changed('lateFee') || payment.changed('discount')) {
        payment.netAmount = parseFloat(payment.amount) + parseFloat(payment.lateFee || 0) - parseFloat(payment.discount || 0);
      }
    }
  }
});

module.exports = Payment;
