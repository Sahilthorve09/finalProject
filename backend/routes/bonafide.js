const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const { BonafideCertificate, User } = require('../models');
const BonafideService = require('../services/bonafideService');
const BonafideCleanupService = require('../services/bonafideCleanupService');
const path = require('path');
const fs = require('fs');

// Get all certificates for a student
router.get('/', authenticate, async (req, res) => {
  try {
    const user = req.user;
    
    // Students can only see their own certificates
    let whereClause = {};
    if (user.userType === 'student') {
      whereClause.studentId = user.id;
    }
    
    const { page = 1, limit = 20, status } = req.query;
    const offset = (page - 1) * limit;

    // Add status filter if provided
    if (status) {
      whereClause.status = status;
    }
    
    whereClause.isActive = true;

    const certificates = await BonafideCertificate.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'student',
          attributes: ['id', 'firstName', 'lastName', 'rollNumber', 'studentId', 'email']
        },
        {
          model: User,
          as: 'issuer',
          attributes: ['id', 'firstName', 'lastName', 'email'],
          required: false
        }
      ],
      limit: parseInt(limit),
      offset: offset,
      order: [['createdAt', 'DESC']]
    });

    res.json({
      success: true,
      data: certificates.rows,
      pagination: {
        total: certificates.count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(certificates.count / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching certificates:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching certificates',
      error: error.message
    });
  }
});

// Generate a new certificate (Admin/Faculty only)
router.post('/generate', authenticate, authorize(['admin', 'faculty']), async (req, res) => {
  try {
    const { studentId, purpose = 'General Purpose' } = req.body;

    if (!studentId) {
      return res.status(400).json({
        success: false,
        message: 'Student ID is required'
      });
    }

    // Verify student exists
    const student = await User.findOne({
      where: { id: studentId, userType: 'student' }
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // Generate certificate
    const certificate = await BonafideService.generateCertificate(studentId, null, purpose);
    
    // Set issuer
    await certificate.update({ issuedBy: req.user.id });

    // Fetch complete certificate data
    const completeCertificate = await BonafideCertificate.findByPk(certificate.id, {
      include: [
        {
          model: User,
          as: 'student',
          attributes: ['id', 'firstName', 'lastName', 'rollNumber', 'studentId', 'email']
        },
        {
          model: User,
          as: 'issuer',
          attributes: ['id', 'firstName', 'lastName', 'email']
        }
      ]
    });

    res.json({
      success: true,
      message: 'Certificate generated successfully',
      data: completeCertificate
    });

  } catch (error) {
    console.error('Error generating certificate:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating certificate',
      error: error.message
    });
  }
});

// Download certificate PDF
router.get('/:id/download', authenticate, async (req, res) => {
  try {
    const certificateId = req.params.id;
    const user = req.user;

    // Fetch certificate
    const certificate = await BonafideCertificate.findByPk(certificateId, {
      include: [
        {
          model: User,
          as: 'student',
          attributes: ['id', 'firstName', 'lastName', 'rollNumber', 'studentId']
        }
      ]
    });

    if (!certificate) {
      return res.status(404).json({
        success: false,
        message: 'Certificate not found'
      });
    }

    // Check permissions
    if (user.userType === 'student' && certificate.studentId !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only download your own certificates.'
      });
    }

    // Generate PDF
    const filePath = await BonafideService.generateCertificatePDF(certificateId);

    // Update certificate status
    await certificate.update({ 
      status: 'downloaded',
      issuedBy: user.userType !== 'student' ? user.id : certificate.issuedBy
    });

    // Set headers for file download
    const fileName = `Bonafide_Certificate_${certificate.certificateNumber.replace(/\//g, '_')}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

    // Stream the file
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);

    // Clean up file after sending (optional)
    fileStream.on('end', () => {
      setTimeout(() => {
        try {
          fs.unlinkSync(filePath);
        } catch (cleanupError) {
          console.log('Could not delete temporary file:', cleanupError.message);
        }
      }, 5000); // Delete after 5 seconds
    });

  } catch (error) {
    console.error('Error downloading certificate:', error);
    res.status(500).json({
      success: false,
      message: 'Error downloading certificate',
      error: error.message
    });
  }
});

// Get certificate details
router.get('/:id', authenticate, async (req, res) => {
  try {
    const certificateId = req.params.id;
    const user = req.user;

    const certificate = await BonafideCertificate.findByPk(certificateId, {
      include: [
        {
          model: User,
          as: 'student',
          attributes: ['id', 'firstName', 'lastName', 'rollNumber', 'studentId', 'email']
        },
        {
          model: User,
          as: 'issuer',
          attributes: ['id', 'firstName', 'lastName', 'email'],
          required: false
        }
      ]
    });

    if (!certificate) {
      return res.status(404).json({
        success: false,
        message: 'Certificate not found'
      });
    }

    // Check permissions
    if (user.userType === 'student' && certificate.studentId !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.json({
      success: true,
      data: certificate
    });

  } catch (error) {
    console.error('Error fetching certificate:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching certificate',
      error: error.message
    });
  }
});

// Delete/Deactivate certificate (Admin only)
router.delete('/:id', authenticate, authorize(['admin']), async (req, res) => {
  try {
    const certificateId = req.params.id;

    const certificate = await BonafideCertificate.findByPk(certificateId);

    if (!certificate) {
      return res.status(404).json({
        success: false,
        message: 'Certificate not found'
      });
    }

    await certificate.update({ isActive: false });

    res.json({
      success: true,
      message: 'Certificate deactivated successfully'
    });

  } catch (error) {
    console.error('Error deleting certificate:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting certificate',
      error: error.message
    });
  }
});

// Admin cleanup management endpoints

// Get cleanup preview (Admin only)
router.get('/admin/cleanup/preview', authenticate, authorize(['admin']), async (req, res) => {
  try {
    const cleanupService = new BonafideCleanupService();
    const preview = await cleanupService.getCleanupPreview();
    
    res.json({
      success: true,
      message: 'Cleanup preview retrieved successfully',
      data: preview
    });

  } catch (error) {
    console.error('Error getting cleanup preview:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting cleanup preview',
      error: error.message
    });
  }
});

// Trigger manual cleanup (Admin only)
router.post('/admin/cleanup/run', authenticate, authorize(['admin']), async (req, res) => {
  try {
    const cleanupService = new BonafideCleanupService();
    const results = await cleanupService.cleanup();
    
    res.json({
      success: true,
      message: 'Cleanup completed successfully',
      data: results
    });

  } catch (error) {
    console.error('Error running cleanup:', error);
    res.status(500).json({
      success: false,
      message: 'Error running cleanup',
      error: error.message
    });
  }
});

// Force cleanup all inactive certificates (Admin only) - Emergency use
router.post('/admin/cleanup/force', authenticate, authorize(['admin']), async (req, res) => {
  try {
    const { confirm } = req.body;
    
    if (!confirm || confirm !== 'I_UNDERSTAND_THIS_WILL_PERMANENTLY_DELETE_DATA') {
      return res.status(400).json({
        success: false,
        message: 'Confirmation required. This action will permanently delete all inactive certificates.',
        required_confirmation: 'I_UNDERSTAND_THIS_WILL_PERMANENTLY_DELETE_DATA'
      });
    }

    const cleanupService = new BonafideCleanupService();
    const results = await cleanupService.forceCleanupAll();
    
    res.json({
      success: true,
      message: 'Force cleanup completed successfully',
      data: results,
      warning: 'All inactive certificates have been permanently deleted'
    });

  } catch (error) {
    console.error('Error running force cleanup:', error);
    res.status(500).json({
      success: false,
      message: 'Error running force cleanup',
      error: error.message
    });
  }
});

// Get cleanup statistics (Admin only)
router.get('/admin/stats/cleanup', authenticate, authorize(['admin']), async (req, res) => {
  try {
    const totalActive = await BonafideCertificate.count({
      where: { isActive: true }
    });
    
    const totalInactive = await BonafideCertificate.count({
      where: { isActive: false }
    });
    
    const cleanupService = new BonafideCleanupService();
    const preview = await cleanupService.getCleanupPreview();
    
    // Get recent certificates (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const recentCertificates = await BonafideCertificate.count({
      where: {
        isActive: true,
        createdAt: {
          [require('sequelize').Op.gte]: sevenDaysAgo
        }
      }
    });
    
    res.json({
      success: true,
      data: {
        totalActiveCertificates: totalActive,
        totalInactiveCertificates: totalInactive,
        certificatesCreatedLast7Days: recentCertificates,
        cleanup: preview,
        retentionPolicy: {
          days: 3,
          description: 'Certificates older than 3 days are automatically cleaned up'
        }
      }
    });

  } catch (error) {
    console.error('Error getting cleanup stats:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting cleanup statistics',
      error: error.message
    });
  }
});

module.exports = router;
