const { User, Payment } = require('../models');
const { Op } = require('sequelize');
const PDFDocument = require('pdfkit');

// Get all students with payment information for admin dashboard
const getAllStudentsPaymentData = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      search = '', 
      department = '', 
      paymentStatus = '', 
      sortBy = 'firstName',
      sortOrder = 'ASC'
    } = req.query;

    const offset = (page - 1) * limit;
    
    // Build where clause for filtering
    const whereClause = {
      userType: 'student',
      isActive: true
    };

    // Search functionality
    if (search) {
      whereClause[Op.or] = [
        { firstName: { [Op.iLike]: `%${search}%` } },
        { lastName: { [Op.iLike]: `%${search}%` } },
        { studentId: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } }
      ];
    }

    // Department filter
    if (department) {
      whereClause.department = department;
    }

    // Payment status filter
    let havingClause = {};
    if (paymentStatus === 'paid') {
      havingClause = { pendingAmount: { [Op.lte]: 0 } };
    } else if (paymentStatus === 'pending') {
      havingClause = { pendingAmount: { [Op.gt]: 0 } };
    } else if (paymentStatus === 'partial') {
      havingClause = { 
        [Op.and]: [
          { pendingAmount: { [Op.gt]: 0 } },
          { paidAmount: { [Op.gt]: 0 } }
        ]
      };
    }

    // Get students with payment calculations
    const students = await User.findAndCountAll({
      where: whereClause,
      attributes: [
        'id', 'firstName', 'lastName', 'studentId', 'email', 'department', 
        'totalFees', 'payableFees', 'paidAmount', 'scholarship', 'semester',
        'lastPaymentDate', 'lastPaymentAmount', 'createdAt'
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [[sortBy, sortOrder.toUpperCase()]],
      include: [{
        model: Payment,
        as: 'payments',
        attributes: ['id', 'amount', 'paymentDate', 'paymentMethod', 'paymentStatus'],
        where: { isActive: true },
        required: false
      }]
    });

    // Calculate payment statistics and filter by payment status if needed
    const studentsWithStats = students.rows.map(student => {
      const totalFees = parseFloat(student.totalFees) || 0;
      const payableFees = parseFloat(student.payableFees) || totalFees;
      const paidAmount = parseFloat(student.paidAmount) || 0;
      const pendingAmount = payableFees - paidAmount;
      
      const studentData = {
        ...student.toJSON(),
        pendingAmount,
        paymentProgress: payableFees > 0 ? ((paidAmount / payableFees) * 100).toFixed(2) : 0,
        paymentStatus: pendingAmount <= 0 ? 'Fully Paid' : 
                      paidAmount > 0 ? 'Partial' : 'Not Paid'
      };

      return studentData;
    });

    // Filter by payment status if specified
    let filteredStudents = studentsWithStats;
    if (paymentStatus) {
      filteredStudents = studentsWithStats.filter(student => {
        if (paymentStatus === 'paid') return student.pendingAmount <= 0;
        if (paymentStatus === 'pending') return student.pendingAmount > 0 && student.paidAmount === 0;
        if (paymentStatus === 'partial') return student.pendingAmount > 0 && student.paidAmount > 0;
        return true;
      });
    }

    // Get overall statistics
    const totalStudents = await User.count({
      where: { userType: 'student', isActive: true }
    });

    const paymentStats = await User.findAll({
      where: { userType: 'student', isActive: true },
      attributes: [
        'totalFees', 'payableFees', 'paidAmount'
      ],
      raw: true
    });

    const overallStats = paymentStats.reduce((acc, student) => {
      const totalFees = parseFloat(student.totalFees) || 0;
      const payableFees = parseFloat(student.payableFees) || totalFees;
      const paidAmount = parseFloat(student.paidAmount) || 0;
      const pendingAmount = payableFees - paidAmount;

      acc.totalFeesAmount += totalFees;
      acc.totalPayableAmount += payableFees;
      acc.totalPaidAmount += paidAmount;
      acc.totalPendingAmount += pendingAmount;

      if (pendingAmount <= 0) acc.fullyPaidCount++;
      else if (paidAmount > 0) acc.partialPaidCount++;
      else acc.notPaidCount++;

      return acc;
    }, {
      totalFeesAmount: 0,
      totalPayableAmount: 0,
      totalPaidAmount: 0,
      totalPendingAmount: 0,
      fullyPaidCount: 0,
      partialPaidCount: 0,
      notPaidCount: 0
    });

    // Get unique departments for filter
    const departments = await User.findAll({
      where: { userType: 'student', isActive: true },
      attributes: ['department'],
      group: ['department'],
      raw: true
    });

    res.json({
      success: true,
      data: {
        students: filteredStudents,
        pagination: {
          total: students.count,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(students.count / limit)
        },
        statistics: {
          totalStudents,
          ...overallStats
        },
        filters: {
          departments: departments.map(d => d.department).filter(Boolean)
        }
      }
    });

  } catch (error) {
    console.error('Get students payment data error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Process cash payment by admin
const processCashPayment = async (req, res) => {
  try {
    const { studentId, amount, paymentType = 'Tuition Fee', description = '' } = req.body;
    const adminUserId = req.user.id;

    // Validate input
    if (!studentId || !amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Student ID and valid amount are required'
      });
    }

    // Get student details
    const student = await User.findOne({
      where: { 
        id: studentId, 
        userType: 'student', 
        isActive: true 
      }
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    const currentPaidAmount = parseFloat(student.paidAmount) || 0;
    const payableAmount = parseFloat(student.payableFees) || 0;
    const pendingAmount = payableAmount - currentPaidAmount;

    // Check if payment amount exceeds pending amount
    if (amount > pendingAmount) {
      return res.status(400).json({
        success: false,
        message: `Payment amount exceeds pending fees. Pending: ₹${pendingAmount.toLocaleString()}`
      });
    }

    // Create payment record
    const receiptNumber = `RCP-${Date.now()}`;
    const payment = await Payment.create({
      studentId: studentId,
      receiptNumber: receiptNumber,
      amount: parseFloat(amount),
      paymentMethod: 'Cash',
      transactionId: `CASH-${Date.now()}`,
      paymentType: paymentType,
      paymentStatus: 'Completed',
      paymentDate: new Date(),
      semester: student.semester,
      description: description || `Cash payment collected by admin for ${student.department}`,
      netAmount: parseFloat(amount),
      collectedBy: adminUserId,
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent')
    });

    // Update student's paid amount
    const newPaidAmount = currentPaidAmount + parseFloat(amount);
    await student.update({
      paidAmount: newPaidAmount,
      lastPaymentDate: new Date(),
      lastPaymentAmount: amount
    });

    // Generate receipt data
    const receiptData = {
      receiptNumber: receiptNumber,
      studentId: student.studentId,
      studentName: `${student.firstName} ${student.lastName}`,
      department: student.department,
      amount: amount,
      paymentMethod: 'Cash',
      paymentType: paymentType,
      transactionId: `CASH-${Date.now()}`,
      date: new Date().toLocaleDateString('en-IN'),
      time: new Date().toLocaleTimeString('en-IN'),
      totalFees: student.totalFees,
      paidAmount: newPaidAmount,
      pendingAmount: payableAmount - newPaidAmount,
      collectedBy: `${req.user.firstName} ${req.user.lastName}`,
      description: description
    };

    res.json({
      success: true,
      message: 'Cash payment processed successfully',
      data: {
        payment: payment.toJSON(),
        receipt: receiptData,
        updatedStudent: {
          id: student.id,
          paidAmount: newPaidAmount,
          pendingAmount: payableAmount - newPaidAmount
        }
      }
    });

  } catch (error) {
    console.error('Cash payment processing error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get student payment history for admin
const getStudentPaymentHistory = async (req, res) => {
  try {
    const { studentId } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    // Get student details
    const student = await User.findOne({
      where: { id: studentId, userType: 'student', isActive: true },
      attributes: ['id', 'studentId', 'firstName', 'lastName', 'department', 'totalFees', 'payableFees', 'paidAmount', 'scholarship']
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // Get payment history
    const payments = await Payment.findAndCountAll({
      where: {
        studentId: studentId,
        isActive: true
      },
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['paymentDate', 'DESC']],
      include: [
        {
          model: User,
          as: 'collector',
          attributes: ['firstName', 'lastName'],
          required: false
        }
      ]
    });

    // Calculate statistics
    const totalPaid = await Payment.sum('netAmount', {
      where: {
        studentId: studentId,
        paymentStatus: 'Completed',
        isActive: true
      }
    }) || 0;

    const payableFees = parseFloat(student.payableFees) || 0;
    const paidAmount = parseFloat(student.paidAmount) || 0;
    const pendingAmount = payableFees - paidAmount;

    res.json({
      success: true,
      data: {
        student: {
          id: student.studentId,
          name: `${student.firstName} ${student.lastName}`,
          department: student.department
        },
        fees: {
          totalFees: parseFloat(student.totalFees) || 0,
          payableFees: payableFees,
          paidAmount: paidAmount,
          pendingAmount: pendingAmount,
          scholarship: student.scholarship || 0
        },
        payments: payments.rows,
        pagination: {
          total: payments.count,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(payments.count / limit)
        },
        statistics: {
          totalPayments: payments.count,
          totalPaidFromRecords: parseFloat(totalPaid),
          averagePayment: payments.count > 0 ? parseFloat(totalPaid) / payments.count : 0
        }
      }
    });

  } catch (error) {
    console.error('Get student payment history error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Generate receipt for admin (same as student but with admin context)
const generateAdminReceipt = async (req, res) => {
  try {
    const receiptData = req.body;

    // Create a new PDF document
    const doc = new PDFDocument();
    
    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="admin-receipt-${receiptData.receiptNumber}.pdf"`);
    
    // Pipe the PDF to the response
    doc.pipe(res);

    // Add content to PDF
    doc.fontSize(20).text('UNISPIDER UNIVERSITY', { align: 'center' });
    doc.fontSize(16).text('Fee Payment Receipt', { align: 'center' });
    doc.fontSize(14).text('(Collected by Admin)', { align: 'center' });
    doc.moveDown();

    // Receipt details
    doc.fontSize(12);
    doc.text(`Receipt Number: ${receiptData.receiptNumber}`, 50, doc.y);
    doc.text(`Date: ${receiptData.date}`, 350, doc.y - 15);
    doc.text(`Time: ${receiptData.time}`, 350, doc.y);
    doc.moveDown();

    // Student details
    doc.text('Student Details:', { underline: true });
    doc.text(`Student ID: ${receiptData.studentId}`);
    doc.text(`Name: ${receiptData.studentName}`);
    doc.text(`Department: ${receiptData.department}`);
    doc.moveDown();

    // Payment details
    doc.text('Payment Details:', { underline: true });
    doc.text(`Amount Paid: ₹${parseFloat(receiptData.amount).toLocaleString()}`);
    doc.text(`Payment Method: ${receiptData.paymentMethod}`);
    doc.text(`Payment Type: ${receiptData.paymentType || 'Tuition Fee'}`);
    doc.text(`Transaction ID: ${receiptData.transactionId}`);
    if (receiptData.collectedBy) {
      doc.text(`Collected By: ${receiptData.collectedBy}`);
    }
    if (receiptData.description) {
      doc.text(`Description: ${receiptData.description}`);
    }
    doc.moveDown();

    // Fee summary
    doc.text('Fee Summary:', { underline: true });
    doc.text(`Total Fees: ₹${parseFloat(receiptData.totalFees).toLocaleString()}`);
    doc.text(`Total Paid: ₹${parseFloat(receiptData.paidAmount).toLocaleString()}`);
    doc.text(`Pending Amount: ₹${parseFloat(receiptData.pendingAmount).toLocaleString()}`);
    doc.moveDown();

    // Footer
    doc.text('Thank you for your payment!', { align: 'center' });
    doc.text('This is a computer generated receipt.', { align: 'center', fontSize: 10 });

    // Finalize the PDF
    doc.end();

  } catch (error) {
    console.error('Admin receipt generation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate receipt'
    });
  }
};

// Get payment dashboard statistics for admin
const getPaymentDashboardStats = async (req, res) => {
  try {
    // Get overall payment statistics
    const totalStudents = await User.count({
      where: { userType: 'student', isActive: true }
    });

    const students = await User.findAll({
      where: { userType: 'student', isActive: true },
      attributes: ['totalFees', 'payableFees', 'paidAmount'],
      raw: true
    });

    const stats = students.reduce((acc, student) => {
      const totalFees = parseFloat(student.totalFees) || 0;
      const payableFees = parseFloat(student.payableFees) || totalFees;
      const paidAmount = parseFloat(student.paidAmount) || 0;
      const pendingAmount = payableFees - paidAmount;

      acc.totalFeesAmount += totalFees;
      acc.totalPayableAmount += payableFees;
      acc.totalPaidAmount += paidAmount;
      acc.totalPendingAmount += pendingAmount;

      if (pendingAmount <= 0) acc.fullyPaidCount++;
      else if (paidAmount > 0) acc.partialPaidCount++;
      else acc.notPaidCount++;

      return acc;
    }, {
      totalFeesAmount: 0,
      totalPayableAmount: 0,
      totalPaidAmount: 0,
      totalPendingAmount: 0,
      fullyPaidCount: 0,
      partialPaidCount: 0,
      notPaidCount: 0
    });

    // Get recent payments
    const recentPayments = await Payment.findAll({
      where: { isActive: true },
      limit: 10,
      order: [['paymentDate', 'DESC']],
      include: [
        {
          model: User,
          as: 'student',
          attributes: ['firstName', 'lastName', 'studentId', 'department'],
          where: { userType: 'student' }
        }
      ]
    });

    // Get payment method distribution
    const paymentMethods = await Payment.findAll({
      attributes: [
        'paymentMethod',
        [Payment.sequelize.fn('COUNT', Payment.sequelize.col('id')), 'count'],
        [Payment.sequelize.fn('SUM', Payment.sequelize.col('netAmount')), 'totalAmount']
      ],
      where: { 
        paymentStatus: 'Completed',
        isActive: true 
      },
      group: ['paymentMethod'],
      raw: true
    });

    res.json({
      success: true,
      data: {
        overview: {
          totalStudents,
          ...stats,
          collectionRate: stats.totalPayableAmount > 0 ? 
            ((stats.totalPaidAmount / stats.totalPayableAmount) * 100).toFixed(2) : 0
        },
        recentPayments: recentPayments.map(payment => ({
          id: payment.id,
          receiptNumber: payment.receiptNumber,
          amount: parseFloat(payment.amount),
          paymentMethod: payment.paymentMethod,
          paymentDate: payment.paymentDate,
          student: payment.student ? {
            name: `${payment.student.firstName} ${payment.student.lastName}`,
            studentId: payment.student.studentId,
            department: payment.student.department
          } : null
        })),
        paymentMethods: paymentMethods.map(pm => ({
          method: pm.paymentMethod,
          count: parseInt(pm.count),
          totalAmount: parseFloat(pm.totalAmount)
        }))
      }
    });

  } catch (error) {
    console.error('Get payment dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

module.exports = {
  getAllStudentsPaymentData,
  processCashPayment,
  getStudentPaymentHistory,
  generateAdminReceipt,
  getPaymentDashboardStats
};
