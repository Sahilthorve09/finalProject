const express = require('express');
const router = express.Router();

const userController = require('../controllers/userController');
const { authenticateToken, authorize } = require('../middleware/security');
const { validateUpdateProfile } = require('../middleware/validation');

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

module.exports = router;
