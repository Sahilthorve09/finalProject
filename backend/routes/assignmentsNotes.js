const express = require('express');
const router = express.Router();

const { authenticateToken, authorize } = require('../middleware/security');
const fileController = require('../controllers/fileController');
const { uploadDocument, handleUploadError } = require('../middleware/fileUploadMiddleware');
const assignmentsNotesController = require('../controllers/assignmentsNotesController');

// Ensure only valid categories are used for this feature
const ensureValidCategory = (req, res, next) => {
  const { category } = req.body;
  if (!category || !['assignment', 'study_material'].includes(category)) {
    return res.status(400).json({
      success: false,
      message: "Invalid or missing category. Use 'assignment' or 'study_material'"
    });
  }
  next();
};

// All routes require authentication
router.use(authenticateToken);

// Student: Get grouped materials (assignments and notes)
router.get('/student', authorize('student'), assignmentsNotesController.getStudentMaterials);

// Faculty/Admin: Get materials for a specific course
router.get('/faculty/course/:courseId', authorize('faculty', 'admin'), assignmentsNotesController.getCourseMaterials);

// Faculty/Admin: Upload assignment or study material (uses generic file upload pipeline)
// Provide in body: { category: 'assignment' | 'study_material', associatedEntityType?: 'Course'|'Subject'|'Department'|'University', associatedEntityId?: number, ... }
router.post(
  '/faculty/upload',
  authorize('faculty', 'admin'),
  ensureValidCategory,
  uploadDocument,
  handleUploadError,
  fileController.uploadDocument
);

module.exports = router;
