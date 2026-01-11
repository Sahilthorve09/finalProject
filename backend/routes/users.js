const express = require('express');
const router = express.Router();

const userController = require('../controllers/userController');
const { authenticateToken, authorize } = require('../middleware/security');
const { validateUpdateProfile } = require('../middleware/validation');
const { uploadProfilePicture, handleUploadError } = require('../middleware/fileUploadMiddleware');

// All routes require authentication
router.use(authenticateToken);

// Dashboard stats - admin and faculty can access
router.get('/stats', authorize('admin', 'faculty'), userController.getDashboardStats);

// Role-based overviews
router.get('/students-overview', authorize('admin', 'faculty'), userController.getStudentsOverview);
router.get('/faculty-overview', authorize('admin', 'faculty'), userController.getFacultyOverview);

// Get all users - admin only
router.get('/', authorize('admin'), userController.getAllUsers);

// Get user by ID - admin and faculty can access, students can only access their own
router.get('/:id', userController.getUserById);

// Update user - admin only
router.put('/:id', authorize('admin'), validateUpdateProfile, userController.updateUser);

// Delete user - admin only
router.delete('/:id', authorize('admin'), userController.deleteUser);

// Deactivate/activate user - admin only
router.patch('/:id/deactivate', authorize('admin'), userController.deactivateUser);
router.patch('/:id/activate', authorize('admin'), userController.activateUser);

// Profile picture routes
// Upload profile picture
router.post('/:id/profile-picture', uploadProfilePicture, handleUploadError, async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    
    // Check permissions - users can only update their own profile picture, or admin can update any
    if (userId !== req.user.id && req.user.userType !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No profile picture uploaded'
      });
    }

    const { User, Document } = require('../models');
    const path = require('path');
    const { getFileStats, deleteUploadedFile } = require('../middleware/fileUploadMiddleware');

    // Find the user
    const user = await User.findByPk(userId);
    if (!user) {
      // Clean up uploaded file
      deleteUploadedFile(req.file.path);
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get file stats
    const fileStats = getFileStats(req.uploadCategory, req.uploadedFileName);
    const fileSize = fileStats ? fileStats.size : req.file.size;

    // Create document record for the profile picture
    const documentData = {
      fileName: req.uploadedFileName,
      originalName: req.file.originalname,
      filePath: path.relative(path.join(__dirname, '../uploads'), req.file.path),
      fileSize: fileSize,
      mimeType: req.file.mimetype,
      fileExtension: path.extname(req.file.originalname),
      category: 'profile_picture',
      uploadedById: req.user.id,
      associatedEntityType: 'User',
      associatedEntityId: userId,
      isPublic: true // Profile pictures are generally public
    };

    const document = await Document.create(documentData);

    // Delete old profile picture if exists
    if (user.profilePictureId) {
      const oldProfilePicture = await Document.findByPk(user.profilePictureId);
      if (oldProfilePicture) {
        const oldFilePath = path.join(__dirname, '../uploads', oldProfilePicture.filePath);
        deleteUploadedFile(oldFilePath);
        await oldProfilePicture.update({ isActive: false });
      }
    }

    // Update user with new profile picture
    await user.update({ profilePictureId: document.id });

    res.status(201).json({
      success: true,
      message: 'Profile picture uploaded successfully',
      data: {
        profilePicture: {
          id: document.id,
          fileName: document.fileName,
          fileUrl: document.getFileUrl(),
          uploadedAt: document.createdAt
        }
      }
    });

  } catch (error) {
    // Clean up uploaded file on error
    if (req.file && req.file.path) {
      const { deleteUploadedFile } = require('../middleware/fileUploadMiddleware');
      deleteUploadedFile(req.file.path);
    }

    console.error('Error uploading profile picture:', error);
    res.status(500).json({
      success: false,
      message: 'Error uploading profile picture',
      error: error.message
    });
  }
});

// Get user profile with profile picture
router.get('/:id/profile', async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    
    // Check permissions - users can view their own profile, faculty/admin can view any
    if (userId !== req.user.id && !['admin', 'faculty'].includes(req.user.userType)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const { User, Document, Department, University } = require('../models');

    // Find user with profile picture and related data
    const user = await User.findByPk(userId, {
      include: [
        {
          model: Document,
          as: 'profilePicture',
          where: { isActive: true },
          required: false
        },
        {
          model: Department,
          as: 'departmentInfo',
          required: false
        },
        {
          model: University,
          as: 'university',
          required: false
        }
      ]
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Format response
    const profileData = {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      userType: user.userType,
      year: user.year,
      semester: user.semester,
      rollNumber: user.rollNumber,
      studentId: user.studentId,
      employeeId: user.employeeId,
      dateOfBirth: user.dateOfBirth,
      gender: user.gender,
      personalNumber: user.personalNumber,
      parentNumber: user.parentNumber,
      address: user.address,
      department: user.departmentInfo?.name || user.department,
      university: user.university?.name,
      profilePicture: user.profilePicture ? {
        id: user.profilePicture.id,
        fileUrl: user.profilePicture.getFileUrl(),
        uploadedAt: user.profilePicture.createdAt
      } : null,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };

    res.json({
      success: true,
      data: profileData
    });

  } catch (error) {
    console.error('Error fetching user profile:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching user profile',
      error: error.message
    });
  }
});

// Delete profile picture
router.delete('/:id/profile-picture', async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    
    // Check permissions - users can only delete their own profile picture, or admin can delete any
    if (userId !== req.user.id && req.user.userType !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const { User, Document } = require('../models');
    const path = require('path');
    const { deleteUploadedFile } = require('../middleware/fileUploadMiddleware');

    // Find the user
    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (!user.profilePictureId) {
      return res.status(404).json({
        success: false,
        message: 'No profile picture found'
      });
    }

    // Find and delete the profile picture document
    const profilePicture = await Document.findByPk(user.profilePictureId);
    if (profilePicture) {
      const filePath = path.join(__dirname, '../uploads', profilePicture.filePath);
      deleteUploadedFile(filePath);
      await profilePicture.update({ isActive: false });
    }

    // Remove profile picture reference from user
    await user.update({ profilePictureId: null });

    res.json({
      success: true,
      message: 'Profile picture deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting profile picture:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting profile picture',
      error: error.message
    });
  }
});

module.exports = router;
