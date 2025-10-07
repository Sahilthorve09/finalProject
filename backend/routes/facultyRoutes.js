const express = require('express');
const router = express.Router();
const {
  createFaculty,
  getFacultyList,
  updateFaculty,
  resetFacultyPassword,
  getFacultyStats,
  getFacultyAvailability
} = require('../controllers/facultyController');
const { authenticateToken, authorize } = require('../middleware/auth');

// Create faculty account (Admin/Principal/HOD only)
router.post('/', 
  authenticateToken,
  authorize('admin', 'faculty'), // Will check specific faculty roles in controller
  createFaculty
);

// Get faculty list with filtering and pagination
router.get('/', 
  authenticateToken,
  authorize('admin', 'faculty'),
  getFacultyList
);

// Get faculty statistics
router.get('/stats', 
  authenticateToken,
  authorize('admin', 'faculty'),
  getFacultyStats
);

// Get availability of principal and HOD
router.get('/availability',
  authenticateToken,
  authorize('admin', 'faculty'),
  getFacultyAvailability
);

// Update faculty member
router.put('/:facultyId', 
  authenticateToken,
  authorize('admin', 'faculty'),
  updateFaculty
);

// Reset faculty password
router.post('/:facultyId/reset-password', 
  authenticateToken,
  authorize('admin', 'faculty'),
  resetFacultyPassword
);

module.exports = router;