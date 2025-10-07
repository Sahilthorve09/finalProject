const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '..', 'uploads');
const timetableDir = path.join(uploadsDir, 'timetables');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

if (!fs.existsSync(timetableDir)) {
  fs.mkdirSync(timetableDir, { recursive: true });
}

// Configure multer storage for exam timetables
const timetableStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, timetableDir);
  },
  filename: function (req, file, cb) {
    // Generate unique filename with timestamp
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const fileName = `timetable-${uniqueSuffix}${path.extname(file.originalname)}`;
    cb(null, fileName);
  }
});

// File filter for PDF files only
const pdfFileFilter = (req, file, cb) => {
  if (file.mimetype === 'application/pdf') {
    cb(null, true);
  } else {
    cb(new Error('Only PDF files are allowed for timetables'), false);
  }
};

// Configure multer for timetable uploads
const uploadTimetable = multer({
  storage: timetableStorage,
  fileFilter: pdfFileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  }
}).single('timetablePdf'); // Field name for the PDF file

// Error handling middleware for multer
const handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File too large. Maximum size allowed is 10MB.'
      });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        success: false,
        message: 'Unexpected field name. Please use "timetablePdf" as the field name.'
      });
    }
  }
  
  if (err.message === 'Only PDF files are allowed for timetables') {
    return res.status(400).json({
      success: false,
      message: 'Only PDF files are allowed for timetables.'
    });
  }
  
  next(err);
};

module.exports = {
  uploadTimetable,
  handleUploadError
};
