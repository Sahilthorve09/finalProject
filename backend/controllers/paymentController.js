const { User, Payment } = require('../models');
const { Op } = require('sequelize');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

// Process payment
const processPayment = async (req, res) => {
  try {
    const { amount, paymentMethod, transactionId } = req.body;
    const userId = req.user.id;

    // Validate input
    if (!amount || amount <= 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid payment amount' 
      });
    }

    // Get user details
    const user = await User.findByPk(userId);
    if (!user || user.userType !== 'student') {
      return res.status(404).json({ 
        success: false, 
        message: 'Student not found' 
      });
    }

    const currentPaidAmount = parseFloat(user.paidAmount) || 0;
    const payableAmount = parseFloat(user.payableFees) || 0;
    const pendingAmount = payableAmount - currentPaidAmount;

    // Check if payment amount exceeds pending amount
    if (amount > pendingAmount) {
      return res.status(400).json({ 
        success: false, 
        message: `Payment amount exceeds pending fees. Pending: ₹${pendingAmount}` 
      });
    }

    // Create payment record
    const receiptNumber = `RCP-${Date.now()}`;
    const payment = await Payment.create({
      studentId: userId,
      receiptNumber: receiptNumber,
      amount: parseFloat(amount),
      paymentMethod: paymentMethod || 'Online',
      transactionId: transactionId || `TXN-${Date.now()}`,
      paymentType: 'Tuition Fee',
      paymentStatus: 'Completed',
      paymentDate: new Date(),
      semester: user.semester,
      description: `Fee payment for ${user.department}`,
      netAmount: parseFloat(amount),
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent')
    });

    // Update user's paid amount
    const newPaidAmount = currentPaidAmount + parseFloat(amount);
    await user.update({ 
      paidAmount: newPaidAmount,
      lastPaymentDate: new Date(),
      lastPaymentAmount: amount
    });

    // Generate receipt data
    const receiptData = {
      receiptNumber: receiptNumber,
      studentId: user.studentId,
      studentName: `${user.firstName} ${user.lastName}`,
      department: user.department,
      amount: amount,
      paymentMethod: paymentMethod || 'Online',
      transactionId: transactionId || `TXN-${Date.now()}`,
      date: new Date().toLocaleDateString('en-IN'),
      time: new Date().toLocaleTimeString('en-IN'),
      totalFees: user.totalFees,
      paidAmount: newPaidAmount,
      pendingAmount: payableAmount - newPaidAmount
    };

    res.json({
      success: true,
      message: 'Payment processed successfully',
      data: {
        paidAmount: newPaidAmount,
        pendingAmount: payableAmount - newPaidAmount,
        receipt: receiptData
      }
    });

  } catch (error) {
    console.error('Payment processing error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error' 
    });
  }
};

// Generate PDF receipt
const generateReceipt = async (req, res) => {
  try {
    const receiptData = req.body;

    // Create a new PDF document
    const doc = new PDFDocument();
    
    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="receipt-${receiptData.receiptNumber}.pdf"`);
    
    // Pipe the PDF to the response
    doc.pipe(res);

    // Add content to PDF
    doc.fontSize(20).text('UNISPIDER UNIVERSITY', { align: 'center' });
    doc.fontSize(16).text('Fee Payment Receipt', { align: 'center' });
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
    doc.text(`Transaction ID: ${receiptData.transactionId}`);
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
    console.error('Receipt generation error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to generate receipt' 
    });
  }
};

// Get payment history
const getPaymentHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10, startDate, endDate, paymentType, paymentStatus } = req.query;
    const offset = (page - 1) * limit;
    
    // Get user details
    const user = await User.findByPk(userId, {
      attributes: ['studentId', 'firstName', 'lastName', 'department', 'totalFees', 'payableFees', 'paidAmount', 'scholarship']
    });

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'Student not found' 
      });
    }

    // Build payment query filters
    const whereClause = {
      studentId: userId,
      isActive: true
    };

    if (paymentType) {
      whereClause.paymentType = paymentType;
    }
    
    if (paymentStatus) {
      whereClause.paymentStatus = paymentStatus;
    }

    if (startDate || endDate) {
      whereClause.paymentDate = {};
      if (startDate) {
        whereClause.paymentDate[Op.gte] = new Date(startDate);
      }
      if (endDate) {
        whereClause.paymentDate[Op.lte] = new Date(endDate);
      }
    }

    // Get payment history
    const payments = await Payment.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: offset,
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

    // Calculate summary statistics
    const totalPaid = await Payment.sum('netAmount', {
      where: {
        studentId: userId,
        paymentStatus: 'Completed',
        isActive: true
      }
    }) || 0;

    const paidAmount = parseFloat(user.paidAmount) || 0;
    const totalFees = parseFloat(user.totalFees) || 0;
    const payableFees = parseFloat(user.payableFees) || 0;
    const pendingAmount = payableFees - paidAmount;

    res.json({
      success: true,
      data: {
        student: {
          id: user.studentId,
          name: `${user.firstName} ${user.lastName}`,
          department: user.department
        },
        fees: {
          totalFees: totalFees,
          payableFees: payableFees,
          paidAmount: paidAmount,
          pendingAmount: pendingAmount,
          scholarship: user.scholarship || 0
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
    console.error('Payment history error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error' 
    });
  }
};

module.exports = {
  processPayment,
  generateReceipt,
  getPaymentHistory
};
