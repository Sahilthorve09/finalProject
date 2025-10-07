const express = require('express');
const router = express.Router();
const { auth, adminOnly } = require('../middleware/auth');
const {
  getAllUniversities,
  getUniversityById,
  getDepartmentsByUniversity,
  getDepartmentById,
  createUniversity,
  createDepartment,
  updateUniversity,
  updateDepartment
} = require('../controllers/universityController');

// Public routes (no auth required for viewing)
router.get('/universities', getAllUniversities);
router.get('/universities/:id', getUniversityById);
router.get('/universities/:universityId/departments', getDepartmentsByUniversity);
router.get('/departments/:id', getDepartmentById);

// Protected routes (Admin only)
router.use(auth); // All routes below require authentication

// University management (Admin only)
router.post('/universities', adminOnly, createUniversity);
router.put('/universities/:id', adminOnly, updateUniversity);

// Department management (Admin only)
router.post('/departments', adminOnly, createDepartment);
router.put('/departments/:id', adminOnly, updateDepartment);

module.exports = router;
