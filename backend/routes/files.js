const express = require('express');
const router = express.Router();
const fileController = require('../controllers/fileController');
const { authenticateToken, authorize } = require('../middleware/security');
const { 
  uploadDocument, 
  uploadMultipleDocuments, 
  uploadAssignment,
  handleUploadError 
} = require('../middleware/fileUploadMiddleware');

// All routes require authentication
router.use(authenticateToken);

// Upload single document
router.post('/upload', uploadDocument, handleUploadError, fileController.uploadDocument);

// Upload multiple documents
router.post('/upload-multiple', uploadMultipleDocuments, handleUploadError, fileController.uploadMultipleDocuments);

// Upload assignment (for faculty/students)
router.post('/upload-assignment', uploadAssignment, handleUploadError, fileController.uploadDocument);

// Download file by ID
router.get('/download/:id', fileController.downloadFile);

// Get file information
router.get('/:id', fileController.getFileInfo);

// Update document metadata
router.put('/:id', fileController.updateDocument);

// Delete document
router.delete('/:id', fileController.deleteDocument);

// Get current user's documents
router.get('/user/my-documents', fileController.getUserDocuments);

// Get specific user's documents (admin only or own documents)
router.get('/user/:userId/documents', fileController.getUserDocuments);

// Admin routes
// Get all documents (admin only)
router.get('/admin/all-documents', authorize('admin'), async (req, res) => {
  try {
    const { category, page = 1, limit = 20 } = req.query;
    const { Document, User } = require('../models');

    const whereClause = {
      isActive: true
    };

    if (category) {
      whereClause.category = category;
    }

    const offset = (page - 1) * limit;

    const { count, rows } = await Document.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: offset,
      order: [['createdAt', 'DESC']],
      include: [{
        model: User,
        as: 'uploadedBy',
        attributes: ['id', 'firstName', 'lastName', 'userType', 'email']
      }]
    });

    const documents = rows.map(doc => ({
      id: doc.id,
      fileName: doc.fileName,
      originalName: doc.originalName,
      fileSize: doc.fileSize,
      mimeType: doc.mimeType,
      fileExtension: doc.fileExtension,
      category: doc.category,
      description: doc.description,
      tags: doc.tags,
      isPublic: doc.isPublic,
      downloadCount: doc.downloadCount,
      lastAccessedAt: doc.lastAccessedAt,
      fileUrl: doc.getFileUrl(),
      uploadedAt: doc.createdAt,
      expiresAt: doc.expiresAt,
      isExpired: doc.isExpired(),
      uploadedBy: doc.uploadedBy
    }));

    res.json({
      success: true,
      data: {
        documents,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Error fetching all documents:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching documents',
      error: error.message
    });
  }
});

// Get file statistics (admin only)
router.get('/admin/statistics', authorize('admin'), async (req, res) => {
  try {
    const { Document } = require('../models');
    const { Op } = require('sequelize');

    // Get overall statistics
    const totalFiles = await Document.count({ where: { isActive: true } });
    const totalSize = await Document.sum('fileSize', { where: { isActive: true } });

    // Get statistics by category
    const categoryStats = await Document.findAll({
      where: { isActive: true },
      attributes: [
        'category',
        [Document.sequelize.fn('COUNT', '*'), 'count'],
        [Document.sequelize.fn('SUM', Document.sequelize.col('fileSize')), 'totalSize']
      ],
      group: ['category']
    });

    // Get recent uploads (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentUploads = await Document.count({
      where: {
        isActive: true,
        createdAt: {
          [Op.gte]: thirtyDaysAgo
        }
      }
    });

    // Get top downloaded files
    const topDownloads = await Document.findAll({
      where: { 
        isActive: true,
        downloadCount: {
          [Op.gt]: 0
        }
      },
      order: [['downloadCount', 'DESC']],
      limit: 10,
      attributes: ['id', 'originalName', 'category', 'downloadCount', 'uploadedById'],
      include: [{
        model: require('../models').User,
        as: 'uploadedBy',
        attributes: ['firstName', 'lastName']
      }]
    });

    res.json({
      success: true,
      data: {
        overview: {
          totalFiles,
          totalSize: totalSize || 0,
          recentUploads
        },
        categoryBreakdown: categoryStats.map(stat => ({
          category: stat.category,
          fileCount: parseInt(stat.dataValues.count),
          totalSize: parseInt(stat.dataValues.totalSize) || 0
        })),
        topDownloads: topDownloads.map(doc => ({
          id: doc.id,
          fileName: doc.originalName,
          category: doc.category,
          downloadCount: doc.downloadCount,
          uploadedBy: doc.uploadedBy ? `${doc.uploadedBy.firstName} ${doc.uploadedBy.lastName}` : 'Unknown'
        }))
      }
    });

  } catch (error) {
    console.error('Error fetching file statistics:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching statistics',
      error: error.message
    });
  }
});

// Cleanup expired files (admin only)
router.post('/admin/cleanup-expired', authorize('admin'), async (req, res) => {
  try {
    const { Document } = require('../models');
    const { Op } = require('sequelize');
    const { deleteUploadedFile } = require('../middleware/fileUploadMiddleware');
    const path = require('path');

    // Find expired files
    const expiredFiles = await Document.findAll({
      where: {
        isActive: true,
        expiresAt: {
          [Op.lt]: new Date()
        }
      }
    });

    const cleanupResults = {
      processed: 0,
      deleted: 0,
      errors: []
    };

    for (const document of expiredFiles) {
      try {
        // Remove file from disk
        const filePath = path.join(__dirname, '../uploads', document.filePath);
        const fileDeleted = deleteUploadedFile(filePath);

        // Mark as inactive
        await document.update({ isActive: false });

        cleanupResults.processed++;
        if (fileDeleted) {
          cleanupResults.deleted++;
        }

      } catch (error) {
        console.error(`Error cleaning up file ${document.id}:`, error);
        cleanupResults.errors.push({
          fileId: document.id,
          fileName: document.originalName,
          error: error.message
        });
      }
    }

    res.json({
      success: true,
      message: `Cleanup completed. Processed ${cleanupResults.processed} expired files.`,
      data: cleanupResults
    });

  } catch (error) {
    console.error('Error during cleanup:', error);
    res.status(500).json({
      success: false,
      message: 'Error during cleanup process',
      error: error.message
    });
  }
});

module.exports = router;
