const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

// Create uploads directory structure
const createUploadDirectories = () => {
  const baseUploadDir = path.join(__dirname, '../uploads');
  const directories = [
    'profile-pictures',
    'documents',
    'assignments',
    'study-materials',
    'certificates',
    'resumes',
    'transcripts',
    'timetables',
    'temp'
  ];

  if (!fs.existsSync(baseUploadDir)) {
    fs.mkdirSync(baseUploadDir, { recursive: true });
  }

  directories.forEach(dir => {
    const dirPath = path.join(baseUploadDir, dir);
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  });
};

// Initialize directories
createUploadDirectories();

// Generate unique filename
const generateFileName = (originalName, category = 'document') => {
  const timestamp = Date.now();
  const randomBytes = crypto.randomBytes(8).toString('hex');
  const extension = path.extname(originalName);
  const sanitizedName = path.basename(originalName, extension).replace(/[^a-zA-Z0-9]/g, '_');
  
  return `${category}_${timestamp}_${randomBytes}_${sanitizedName}${extension}`;
};

// Get upload directory based on category
const getUploadDirectory = (category) => {
  const categoryDirMap = {
    'profile_picture': 'profile-pictures',
    'assignment': 'assignments',
    'study_material': 'study-materials',
    'resume': 'resumes',
    'certificate': 'certificates',
    'transcript': 'transcripts',
    'document': 'documents',
    'timetable': 'timetables',
    'other': 'documents'
  };

  const dirName = categoryDirMap[category] || 'documents';
  return path.join(__dirname, '../uploads', dirName);
};

// Profile Picture Upload Configuration
const profilePictureStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = getUploadDirectory('profile_picture');
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const fileName = generateFileName(file.originalname, 'profile');
    req.uploadedFileName = fileName;
    req.uploadCategory = 'profile_picture';
    cb(null, fileName);
  }
});

const profilePictureFilter = (req, file, cb) => {
  const allowedMimeTypes = [
    'image/jpeg',
    'image/jpg', 
    'image/png',
    'image/gif',
    'image/webp'
  ];
  
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only image files (JPEG, PNG, GIF, WebP) are allowed for profile pictures'), false);
  }
};

// Document Upload Configuration
const documentStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const category = req.body.category || 'document';
    const uploadDir = getUploadDirectory(category);
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const category = req.body.category || 'document';
    const fileName = generateFileName(file.originalname, category);
    req.uploadedFileName = fileName;
    req.uploadCategory = category;
    cb(null, fileName);
  }
});

const documentFilter = (req, file, cb) => {
  const allowedMimeTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'image/jpeg',
    'image/png',
    'image/jpg'
  ];
  
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('File type not allowed. Supported formats: PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, TXT, JPG, PNG'), false);
  }
};

// Assignment Upload Configuration (for study materials, assignments, etc.)
const assignmentStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = getUploadDirectory('assignment');
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const fileName = generateFileName(file.originalname, 'assignment');
    req.uploadedFileName = fileName;
    req.uploadCategory = 'assignment';
    cb(null, fileName);
  }
});

const assignmentFilter = (req, file, cb) => {
  const allowedMimeTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain'
  ];
  
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only PDF, DOC, DOCX, and TXT files are allowed for assignments'), false);
  }
};

// Create upload instances
const uploadProfilePicture = multer({
  storage: profilePictureStorage,
  fileFilter: profilePictureFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit for profile pictures
    files: 1
  }
}).single('profilePicture');

const uploadDocument = multer({
  storage: documentStorage,
  fileFilter: documentFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit for documents
    files: 1
  }
}).single('document');

const uploadMultipleDocuments = multer({
  storage: documentStorage,
  fileFilter: documentFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB per file
    files: 5 // Maximum 5 files
  }
}).array('documents', 5);

const uploadAssignment = multer({
  storage: assignmentStorage,
  fileFilter: assignmentFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit for assignments
    files: 1
  }
}).single('assignment');

// Error handling middleware
const handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    switch (err.code) {
      case 'LIMIT_FILE_SIZE':
        return res.status(400).json({
          success: false,
          message: `File too large. Maximum size allowed is ${err.field === 'profilePicture' ? '5MB' : '10MB'}.`
        });
      case 'LIMIT_FILE_COUNT':
        return res.status(400).json({
          success: false,
          message: 'Too many files uploaded.'
        });
      case 'LIMIT_UNEXPECTED_FILE':
        return res.status(400).json({
          success: false,
          message: 'Unexpected file field. Please check the field name.'
        });
      default:
        return res.status(400).json({
          success: false,
          message: 'File upload error: ' + err.message
        });
    }
  }
  
  if (err.message.includes('Only') || err.message.includes('File type')) {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }
  
  next(err);
};

// Utility function to delete uploaded file
const deleteUploadedFile = (filePath) => {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return true;
    }
  } catch (error) {
    console.error('Error deleting file:', error);
  }
  return false;
};

// Get file path helper
const getFilePath = (category, fileName) => {
  const uploadDir = getUploadDirectory(category);
  return path.join(uploadDir, fileName);
};

// Check if file exists
const fileExists = (category, fileName) => {
  const filePath = getFilePath(category, fileName);
  return fs.existsSync(filePath);
};

// Get file stats
const getFileStats = (category, fileName) => {
  try {
    const filePath = getFilePath(category, fileName);
    if (fs.existsSync(filePath)) {
      return fs.statSync(filePath);
    }
  } catch (error) {
    console.error('Error getting file stats:', error);
  }
  return null;
};

module.exports = {
  uploadProfilePicture,
  uploadDocument,
  uploadMultipleDocuments,
  uploadAssignment,
  handleUploadError,
  deleteUploadedFile,
  getFilePath,
  fileExists,
  getFileStats,
  getUploadDirectory,
  generateFileName
};
