const fs = require('fs');
const path = require('path');
const { Document, User, Enrollment, Course } = require('../models');
const { getFilePath, deleteUploadedFile, fileExists, getFileStats } = require('../middleware/fileUploadMiddleware');

// Upload a single document
const uploadDocument = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const { 
      category = 'document',
      description,
      tags,
      isPublic = false,
      associatedEntityType,
      associatedEntityId,
      expiresAt
    } = req.body;

    // Get file stats
    const fileStats = getFileStats(req.uploadCategory, req.uploadedFileName);
    const fileSize = fileStats ? fileStats.size : req.file.size;

    // Create document record
    const documentData = {
      fileName: req.uploadedFileName,
      originalName: req.file.originalname,
      filePath: path.relative(path.join(__dirname, '../uploads'), req.file.path),
      fileSize: fileSize,
      mimeType: req.file.mimetype,
      fileExtension: path.extname(req.file.originalname),
      category: category,
      uploadedById: req.user.id,
      associatedEntityType: associatedEntityType || null,
      associatedEntityId: associatedEntityId || null,
      isPublic: isPublic === 'true' || isPublic === true,
      description: description || null,
      tags: tags ? (Array.isArray(tags) ? tags : JSON.parse(tags)) : null,
      expiresAt: expiresAt ? new Date(expiresAt) : null
    };

    const document = await Document.create(documentData);

    res.status(201).json({
      success: true,
      message: 'File uploaded successfully',
      data: {
        id: document.id,
        fileName: document.fileName,
        originalName: document.originalName,
        fileSize: document.fileSize,
        mimeType: document.mimeType,
        category: document.category,
        fileUrl: document.getFileUrl(),
        uploadedAt: document.createdAt
      }
    });

  } catch (error) {
    // Clean up uploaded file on error
    if (req.file && req.file.path) {
      deleteUploadedFile(req.file.path);
    }

    console.error('Error uploading document:', error);
    res.status(500).json({
      success: false,
      message: 'Error uploading file',
      error: error.message
    });
  }
};

// Upload multiple documents
const uploadMultipleDocuments = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No files uploaded'
      });
    }

    const { 
      category = 'document',
      description,
      tags,
      isPublic = false,
      associatedEntityType,
      associatedEntityId,
      expiresAt
    } = req.body;

    const uploadedDocuments = [];
    const failedUploads = [];

    for (const file of req.files) {
      try {
        const fileStats = fs.statSync(file.path);
        const fileSize = fileStats ? fileStats.size : file.size;

        const documentData = {
          fileName: file.filename,
          originalName: file.originalname,
          filePath: path.relative(path.join(__dirname, '../uploads'), file.path),
          fileSize: fileSize,
          mimeType: file.mimetype,
          fileExtension: path.extname(file.originalname),
          category: category,
          uploadedById: req.user.id,
          associatedEntityType: associatedEntityType || null,
          associatedEntityId: associatedEntityId || null,
          isPublic: isPublic === 'true' || isPublic === true,
          description: description || null,
          tags: tags ? (Array.isArray(tags) ? tags : JSON.parse(tags)) : null,
          expiresAt: expiresAt ? new Date(expiresAt) : null
        };

        const document = await Document.create(documentData);
        uploadedDocuments.push({
          id: document.id,
          fileName: document.fileName,
          originalName: document.originalName,
          fileSize: document.fileSize,
          mimeType: document.mimeType,
          category: document.category,
          fileUrl: document.getFileUrl(),
          uploadedAt: document.createdAt
        });

      } catch (error) {
        console.error(`Error saving file ${file.originalname}:`, error);
        failedUploads.push({
          fileName: file.originalname,
          error: error.message
        });
        // Clean up the file that failed to save
        deleteUploadedFile(file.path);
      }
    }

    res.status(201).json({
      success: true,
      message: `${uploadedDocuments.length} files uploaded successfully`,
      data: {
        uploaded: uploadedDocuments,
        failed: failedUploads,
        totalUploaded: uploadedDocuments.length,
        totalFailed: failedUploads.length
      }
    });

  } catch (error) {
    // Clean up all uploaded files on error
    if (req.files) {
      req.files.forEach(file => {
        if (file.path) {
          deleteUploadedFile(file.path);
        }
      });
    }

    console.error('Error uploading multiple documents:', error);
    res.status(500).json({
      success: false,
      message: 'Error uploading files',
      error: error.message
    });
  }
};

// Helper: determine student access to a document based on associations
const studentCanAccess = async (user, document) => {
  if (document.isPublic || document.uploadedById === user.id) return true;

  // Load enrollments and derive associations
  const enrollments = await Enrollment.findAll({
    where: { studentId: user.id, isActive: true },
    include: [{ model: Course, as: 'course', attributes: ['id', 'subjectId', 'departmentId', 'universityId'] }]
  });
  const courseIds = enrollments.map(e => e.courseId).filter(Boolean);
  const subjectIds = enrollments.map(e => e.course?.subjectId).filter(Boolean);
  const departmentId = user.departmentId || null;
  const universityId = user.universityId || null;

  switch (document.associatedEntityType) {
    case 'Course':
      return courseIds.includes(document.associatedEntityId);
    case 'Subject':
      return subjectIds.includes(document.associatedEntityId);
    case 'Department':
      return departmentId && departmentId === document.associatedEntityId;
    case 'University':
      return universityId && universityId === document.associatedEntityId;
    default:
      return false;
  }
};

// Download a file
const downloadFile = async (req, res) => {
  try {
    const { id } = req.params;
    const document = await Document.findOne({
      where: { 
        id: id,
        isActive: true
      },
      include: [{
        model: User,
        as: 'uploadedBy',
        attributes: ['id', 'firstName', 'lastName', 'userType']
      }]
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    // Check if file is expired
    if (document.isExpired()) {
      return res.status(410).json({
        success: false,
        message: 'File has expired'
      });
    }

    // Check permissions
    let canAccess = document.isPublic || document.uploadedById === req.user.id || req.user.userType === 'admin' ||
      (req.user.userType === 'faculty' && (document.category === 'assignment' || document.category === 'study_material'));

    if (!canAccess && req.user.userType === 'student') {
      canAccess = await studentCanAccess(req.user, document);
    }

    if (!canAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const filePath = path.join(__dirname, '../uploads', document.filePath);

    // Check if file exists on disk
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'File not found on server'
      });
    }

    // Increment download count
    await document.incrementDownloadCount();

    // Set appropriate headers
    res.setHeader('Content-Type', document.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${document.originalName}"`);

    // Stream the file
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);

  } catch (error) {
    console.error('Error downloading file:', error);
    res.status(500).json({
      success: false,
      message: 'Error downloading file',
      error: error.message
    });
  }
};

// Get user's documents
const getUserDocuments = async (req, res) => {
  try {
    const { category, page = 1, limit = 10 } = req.query;
    const userId = req.params.userId || req.user.id;

    // Check permissions
    if (userId != req.user.id && req.user.userType !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const whereClause = {
      uploadedById: userId,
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
        attributes: ['id', 'firstName', 'lastName', 'userType']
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
      isExpired: doc.isExpired()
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
    console.error('Error fetching user documents:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching documents',
      error: error.message
    });
  }
};

// Delete a document
const deleteDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const document = await Document.findOne({
      where: { 
        id: id,
        isActive: true
      }
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found'
      });
    }

    // Check permissions
    const canDelete = 
      document.uploadedById === req.user.id || 
      req.user.userType === 'admin';

    if (!canDelete) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Remove file from disk
    const filePath = path.join(__dirname, '../uploads', document.filePath);
    const fileDeleted = deleteUploadedFile(filePath);

    // Mark document as inactive
    await document.update({ isActive: false });

    res.json({
      success: true,
      message: 'Document deleted successfully',
      data: {
        fileDeleted: fileDeleted
      }
    });

  } catch (error) {
    console.error('Error deleting document:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting document',
      error: error.message
    });
  }
};

// Update document metadata
const updateDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const { description, tags, isPublic } = req.body;

    const document = await Document.findOne({
      where: { 
        id: id,
        isActive: true
      }
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found'
      });
    }

    // Check permissions
    const canUpdate = 
      document.uploadedById === req.user.id || 
      req.user.userType === 'admin';

    if (!canUpdate) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const updateData = {};
    if (description !== undefined) updateData.description = description;
    if (tags !== undefined) updateData.tags = Array.isArray(tags) ? tags : JSON.parse(tags || '[]');
    if (isPublic !== undefined) updateData.isPublic = isPublic === 'true' || isPublic === true;

    await document.update(updateData);

    res.json({
      success: true,
      message: 'Document updated successfully',
      data: {
        id: document.id,
        description: document.description,
        tags: document.tags,
        isPublic: document.isPublic,
        updatedAt: document.updatedAt
      }
    });

  } catch (error) {
    console.error('Error updating document:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating document',
      error: error.message
    });
  }
};

// Get file info
const getFileInfo = async (req, res) => {
  try {
    const { id } = req.params;
    const document = await Document.findOne({
      where: { 
        id: id,
        isActive: true
      },
      include: [{
        model: User,
        as: 'uploadedBy',
        attributes: ['id', 'firstName', 'lastName', 'userType']
      }]
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    // Check permissions
    let canView = document.isPublic || document.uploadedById === req.user.id || req.user.userType === 'admin' ||
      (req.user.userType === 'faculty' && (document.category === 'assignment' || document.category === 'study_material'));

    if (!canView && req.user.userType === 'student') {
      canView = await studentCanAccess(req.user, document);
    }

    if (!canView) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.json({
      success: true,
      data: {
        id: document.id,
        fileName: document.fileName,
        originalName: document.originalName,
        fileSize: document.fileSize,
        mimeType: document.mimeType,
        fileExtension: document.fileExtension,
        category: document.category,
        description: document.description,
        tags: document.tags,
        isPublic: document.isPublic,
        downloadCount: document.downloadCount,
        lastAccessedAt: document.lastAccessedAt,
        fileUrl: document.getFileUrl(),
        uploadedAt: document.createdAt,
        updatedAt: document.updatedAt,
        expiresAt: document.expiresAt,
        isExpired: document.isExpired(),
        uploadedBy: document.uploadedBy
      }
    });

  } catch (error) {
    console.error('Error fetching file info:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching file information',
      error: error.message
    });
  }
};

module.exports = {
  uploadDocument,
  uploadMultipleDocuments,
  downloadFile,
  getUserDocuments,
  deleteDocument,
  updateDocument,
  getFileInfo
};
