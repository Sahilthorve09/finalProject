const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { authenticateToken, authorize } = require('../middleware/security');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads/study-materials');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /pdf|doc|docx|ppt|pptx|txt/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only document files are allowed'));
    }
  }
});

// Simple in-memory storage for demo purposes
// In a real app, this would be stored in the database
let studyMaterials = {
  'First Year': {
    studyMaterial: [
      { id: 1, title: 'Math 101 Notes', date: '2024-06-12', type: 'study', fileName: 'math-101-notes.pdf' },
      { id: 2, title: 'Physics 101 Notes', date: '2024-06-12', type: 'study', fileName: 'physics-101-notes.pdf' },
    ],
    assignmentMaterial: [
      { id: 3, title: 'Math Assignment 1', date: '2024-06-12', type: 'assignment', fileName: 'math-assignment-1.pdf' },
      { id: 4, title: 'Physics Assignment 1', date: '2024-06-12', type: 'assignment', fileName: 'physics-assignment-1.pdf' },
    ]
  },
  'Second Year': {
    studyMaterial: [
      { id: 5, title: 'Data Structures Notes', date: '2024-08-15', type: 'study', fileName: 'ds-notes.pdf' },
    ],
    assignmentMaterial: [
      { id: 6, title: 'Data Structures Assignment 1', date: '2024-08-15', type: 'assignment', fileName: 'ds-assignment-1.pdf' },
    ]
  },
  'Third Year': {
    studyMaterial: [
      { id: 7, title: 'AI Endsem Notes', date: '2024-11-20', type: 'study', fileName: 'ai-notes.pdf' },
    ],
    assignmentMaterial: [
      { id: 8, title: 'AI Assignment 1', date: '2024-11-20', type: 'assignment', fileName: 'ai-assignment-1.pdf' },
    ]
  },
  'Fourth Year': {
    studyMaterial: [
      { id: 9, title: 'Research Paper Guidelines', date: '2024-12-10', type: 'study', fileName: 'research-guidelines.pdf' },
    ],
    assignmentMaterial: [
      { id: 10, title: 'Final Year Project', date: '2024-12-10', type: 'assignment', fileName: 'fyp-guidelines.pdf' },
    ]
  }
};

let nextId = 11;

// Get study materials by year (Student/Faculty)
router.get('/:year', authenticateToken, async (req, res) => {
  try {
    const { year } = req.params;
    const materials = studyMaterials[year] || { studyMaterial: [], assignmentMaterial: [] };
    
    res.json({
      success: true,
      data: materials
    });
  } catch (error) {
    console.error('Error fetching study materials:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching study materials',
      error: error.message
    });
  }
});

// Upload new study material (Faculty only)
router.post('/:year', authenticateToken, authorize('faculty'), upload.single('file'), async (req, res) => {
  try {
    const { year } = req.params;
    const { title, type = 'study' } = req.body;
    const file = req.file;

    if (!title || !file) {
      return res.status(400).json({
        success: false,
        message: 'Title and file are required'
      });
    }

    const material = {
      id: nextId++,
      title,
      date: new Date().toISOString().split('T')[0],
      type,
      fileName: file.filename,
      originalName: file.originalname,
      uploadedBy: req.user.id,
      createdAt: new Date()
    };

    if (!studyMaterials[year]) {
      studyMaterials[year] = { studyMaterial: [], assignmentMaterial: [] };
    }

    if (type === 'assignment') {
      studyMaterials[year].assignmentMaterial.push(material);
    } else {
      studyMaterials[year].studyMaterial.push(material);
    }

    res.status(201).json({
      success: true,
      message: 'Study material uploaded successfully',
      data: material
    });
  } catch (error) {
    console.error('Error uploading study material:', error);
    res.status(500).json({
      success: false,
      message: 'Error uploading study material',
      error: error.message
    });
  }
});

// Download study material file
router.get('/download/:year/:id', authenticateToken, async (req, res) => {
  try {
    const { year, id } = req.params;
    const materials = studyMaterials[year];
    
    if (!materials) {
      return res.status(404).json({
        success: false,
        message: 'Year not found'
      });
    }

    const material = [...materials.studyMaterial, ...materials.assignmentMaterial]
      .find(m => m.id === parseInt(id));

    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Material not found'
      });
    }

    const filePath = path.join(__dirname, '../uploads/study-materials', material.fileName);
    
    // Check if file exists
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'File not found on server'
      });
    }

    // Set appropriate headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${material.originalName || material.title}.pdf"`);
    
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
});

// Delete study material (Faculty only)
router.delete('/:year/:id', authenticateToken, authorize('faculty'), async (req, res) => {
  try {
    const { year, id } = req.params;
    const materials = studyMaterials[year];
    
    if (!materials) {
      return res.status(404).json({
        success: false,
        message: 'Year not found'
      });
    }

    const materialId = parseInt(id);
    let material = null;
    let materialType = null;

    // Find and remove the material
    const studyIndex = materials.studyMaterial.findIndex(m => m.id === materialId);
    if (studyIndex !== -1) {
      material = materials.studyMaterial[studyIndex];
      materials.studyMaterial.splice(studyIndex, 1);
      materialType = 'study';
    } else {
      const assignmentIndex = materials.assignmentMaterial.findIndex(m => m.id === materialId);
      if (assignmentIndex !== -1) {
        material = materials.assignmentMaterial[assignmentIndex];
        materials.assignmentMaterial.splice(assignmentIndex, 1);
        materialType = 'assignment';
      }
    }

    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Material not found'
      });
    }

    // Delete the file from filesystem
    const filePath = path.join(__dirname, '../uploads/study-materials', material.fileName);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    res.json({
      success: true,
      message: 'Study material deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting study material:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting study material',
      error: error.message
    });
  }
});

module.exports = router;