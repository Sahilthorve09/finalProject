const express = require('express');
const router = express.Router();
const multer = require('multer');
const { auth } = require('../middleware/auth');
const BulkAdmissionController = require('../controllers/bulkAdmissionController');
const ExcelTemplateGenerator = require('../utils/excelTemplateGenerator');
const path = require('path');

// Configure multer for file upload
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedMimeTypes = [
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/csv'
    ];
    if (allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only Excel (.xlsx, .xls) and CSV files are allowed'));
    }
  }
});

// Require admin access for all bulk admission routes
router.use(auth);
router.use((req, res, next) => {
  if (req.user.userType !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
});

/**
 * @route GET /api/bulk-admission/templates/:type
 * @desc Download Excel template for bulk upload
 * @access Admin only
 */
router.get('/templates/:type', async (req, res) => {
  try {
    const { type } = req.params;
    
    if (!['students', 'faculty'].includes(type)) {
      return res.status(400).json({ error: 'Invalid template type' });
    }
    
    const templatePath = path.join(__dirname, '../temp', `${type}_template_${Date.now()}.xlsx`);
    await ExcelTemplateGenerator.generateAndSave(type, templatePath);
    
    res.download(templatePath, `${type}_bulk_upload_template.xlsx`, (err) => {
      if (err) {
        console.error('Template download error:', err);
      }
      // Clean up temp file
      require('fs').unlink(templatePath, () => {});
    });
    
  } catch (error) {
    console.error('Template generation error:', error);
    res.status(500).json({ error: 'Failed to generate template' });
  }
});

/**
 * @route POST /api/bulk-admission/upload
 * @desc Upload and validate bulk admission file
 * @access Admin only
 */
router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    await BulkAdmissionController.uploadBulkFile(req, res);
  } catch (error) {
    console.error('Bulk upload error:', error);
    res.status(500).json({ 
      error: 'Upload failed', 
      details: error.message 
    });
  }
});

/**
 * @route GET /api/bulk-admission/sessions/:uploadId
 * @desc Get upload session details
 * @access Admin only
 */
router.get('/sessions/:uploadId', async (req, res) => {
  try {
    const { uploadId } = req.params;
    const session = await BulkAdmissionController.getUploadSession(uploadId);
    
    if (!session) {
      return res.status(404).json({ error: 'Upload session not found' });
    }
    
    // Only return session if user owns it or is admin
    if (session.uploadedBy !== req.user.id && req.user.userType !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    res.json({
      uploadId: session.uploadId,
      type: session.type,
      status: session.status,
      summary: {
        totalRecords: session.totalRecords,
        validRecords: session.validRecords,
        invalidRecords: session.invalidRecords,
        requiresApproval: session.approvalRequired,
        totalScholarshipValue: session.totalScholarshipValue
      },
      uploadedAt: session.uploadedAt,
      uploadedBy: session.uploadedBy,
      expiresAt: session.expiresAt
    });
    
  } catch (error) {
    console.error('Get session error:', error);
    res.status(500).json({ error: 'Failed to retrieve session' });
  }
});

/**
 * @route POST /api/bulk-admission/sessions/:uploadId/request-approval
 * @desc Request financial approval for high-value scholarships
 * @access Admin only
 */
router.post('/sessions/:uploadId/request-approval', async (req, res) => {
  try {
    await BulkAdmissionController.requestFinancialApproval(req, res);
  } catch (error) {
    console.error('Approval request error:', error);
    res.status(500).json({ error: 'Approval request failed' });
  }
});

/**
 * @route POST /api/bulk-admission/sessions/:uploadId/approve
 * @desc Approve financial aspects of bulk upload (Principal/Finance Head only)
 * @access Principal/Admin with financial approval rights
 */
router.post('/sessions/:uploadId/approve', async (req, res) => {
  try {
    // Check if user has financial approval rights
    if (!['principal', 'admin'].includes(req.user.facultyRole || req.user.userType)) {
      return res.status(403).json({ 
        error: 'Only Principal or Admin can approve financial requests' 
      });
    }
    
    const { uploadId } = req.params;
    const { approved, comments } = req.body;
    
    const result = await BulkAdmissionController.processFinancialApproval(
      uploadId, 
      req.user.id, 
      approved, 
      comments
    );
    
    res.json({
      success: true,
      status: approved ? 'approved' : 'rejected',
      approvedBy: req.user.id,
      comments: comments || '',
      approvedAt: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Financial approval error:', error);
    res.status(500).json({ error: 'Approval processing failed' });
  }
});

/**
 * @route POST /api/bulk-admission/sessions/:uploadId/import
 * @desc Execute the bulk import after all approvals
 * @access Admin only
 */
router.post('/sessions/:uploadId/import', async (req, res) => {
  try {
    await BulkAdmissionController.executeImport(req, res);
  } catch (error) {
    console.error('Import execution error:', error);
    res.status(500).json({ error: 'Import failed' });
  }
});

/**
 * @route GET /api/bulk-admission/approvals/pending
 * @desc Get pending financial approval requests
 * @access Principal/Admin only
 */
router.get('/approvals/pending', async (req, res) => {
  try {
    if (!['principal', 'admin'].includes(req.user.facultyRole || req.user.userType)) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const pendingApprovals = await BulkAdmissionController.getPendingApprovals();
    
    res.json({
      success: true,
      approvals: pendingApprovals.map(approval => ({
        uploadId: approval.uploadId,
        requestedBy: approval.requestedBy,
        requestedAt: approval.requestedAt,
        scholarshipValue: approval.scholarshipValue,
        riskLevel: approval.riskLevel,
        studentCount: approval.session?.validRecords || 0,
        comments: approval.comments
      }))
    });
    
  } catch (error) {
    console.error('Get pending approvals error:', error);
    res.status(500).json({ error: 'Failed to retrieve pending approvals' });
  }
});

/**
 * @route GET /api/bulk-admission/audit/:uploadId
 * @desc Get audit trail for a specific upload
 * @access Admin only
 */
router.get('/audit/:uploadId', async (req, res) => {
  try {
    const { uploadId } = req.params;
    const auditTrail = await BulkAdmissionController.getAuditTrail(uploadId);
    
    res.json({
      success: true,
      uploadId,
      auditTrail
    });
    
  } catch (error) {
    console.error('Audit trail error:', error);
    res.status(500).json({ error: 'Failed to retrieve audit trail' });
  }
});

/**
 * @route GET /api/bulk-admission/reports/financial-summary
 * @desc Generate financial impact report for all imports
 * @access Principal/Admin only
 */
router.get('/reports/financial-summary', async (req, res) => {
  try {
    if (!['principal', 'admin'].includes(req.user.facultyRole || req.user.userType)) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const { startDate, endDate } = req.query;
    const report = await BulkAdmissionController.generateFinancialReport(startDate, endDate);
    
    res.json({
      success: true,
      period: { startDate, endDate },
      summary: {
        totalImports: report.totalImports,
        totalStudentsAdmitted: report.totalStudentsAdmitted,
        totalScholarshipGranted: report.totalScholarshipGranted,
        averageScholarshipPerStudent: report.averageScholarshipPerStudent,
        departmentBreakdown: report.departmentBreakdown
      },
      riskAnalysis: report.riskAnalysis
    });
    
  } catch (error) {
    console.error('Financial report error:', error);
    res.status(500).json({ error: 'Failed to generate financial report' });
  }
});

// Error handling middleware
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large. Maximum size is 10MB.' });
    }
    return res.status(400).json({ error: 'File upload error: ' + error.message });
  }
  
  console.error('Bulk admission route error:', error);
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = router;
