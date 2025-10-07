const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const { uploadTimetable, handleUploadError } = require('../middleware/fileUpload');
const { ExamTimetable, User, University, Department, Notification } = require('../models');
const { Op } = require('sequelize');
const fs = require('fs').promises;
const path = require('path');

// Get all exam timetables (Students, Faculty, Admin)
router.get('/', authenticate, async (req, res) => {
  try {
    const { 
      year, 
      examType, 
      departmentId, 
      page = 1, 
      limit = 20 
    } = req.query;
    
    const user = req.user;
    const offset = (page - 1) * limit;
    
    let whereClause = {
      isActive: true,
      universityId: user.universityId
    };
    
    // Apply filters
    if (year) whereClause.year = year;
    if (examType) whereClause.examType = examType;
    if (departmentId) whereClause.departmentId = departmentId;
    
    // Students and Faculty can only see their department's timetables
    if (user.userType === 'student' || user.userType === 'faculty') {
      if (user.departmentId) {
        whereClause[Op.or] = [
          { departmentId: user.departmentId },
          { departmentId: null } // University-wide timetables
        ];
      }
    }
    
    const timetables = await ExamTimetable.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'publisher',
          attributes: ['id', 'firstName', 'lastName', 'email']
        },
        {
          model: University,
          as: 'university',
          attributes: ['id', 'name', 'code']
        },
        {
          model: Department,
          as: 'department',
          attributes: ['id', 'name', 'code'],
          required: false
        }
      ],
      limit: parseInt(limit),
      offset: offset,
      order: [['publishedAt', 'DESC']]
    });
    
    res.json({
      success: true,
      data: timetables.rows,
      pagination: {
        total: timetables.count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(timetables.count / limit)
      }
    });
    
  } catch (error) {
    console.error('Error fetching exam timetables:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching exam timetables',
      error: error.message
    });
  }
});

// Publish new exam timetable (Admin only)
router.post('/publish', authenticate, authorize(['admin']), uploadTimetable, handleUploadError, async (req, res) => {
  try {
    const {
      year,
      examType,
      title,
      description,
      examStartDate,
      examEndDate,
      departmentId
    } = req.body;
    
    const user = req.user;
    
    // Validate required fields
    if (!year || !examType || !title) {
      // Clean up uploaded file if validation fails
      if (req.file) {
        await fs.unlink(req.file.path).catch(console.error);
      }
      return res.status(400).json({
        success: false,
        message: 'Year, exam type, and title are required'
      });
    }
    
    // Validate file upload
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'PDF file is required'
      });
    }
    
    // Generate title if not provided
    const yearNames = { 1: 'First Year', 2: 'Second Year', 3: 'Third Year', 4: 'Fourth Year' };
    const examTypeNames = { 
      insem: 'Internal Semester', 
      endsem: 'End Semester', 
      remedial: 'Remedial', 
      special: 'Special' 
    };
    
    const autoTitle = title || `${yearNames[year]} ${examTypeNames[examType]} Exam Timetable`;
    
    // Check if similar timetable already exists
    const existingTimetable = await ExamTimetable.findOne({
      where: {
        year: year,
        examType: examType,
        departmentId: departmentId || null,
        universityId: user.universityId,
        isActive: true
      }
    });
    
    if (existingTimetable) {
      // Clean up uploaded file
      await fs.unlink(req.file.path).catch(console.error);
      return res.status(400).json({
        success: false,
        message: `A timetable for ${yearNames[year]} ${examTypeNames[examType]} exam already exists. Please deactivate the existing one first.`
      });
    }
    
    // Create timetable record
    const timetable = await ExamTimetable.create({
      universityId: user.universityId,
      departmentId: departmentId || null,
      year: parseInt(year),
      examType: examType,
      title: autoTitle,
      description: description || null,
      pdfFileName: req.file.originalname,
      pdfFilePath: req.file.path,
      fileSize: req.file.size,
      examStartDate: examStartDate || null,
      examEndDate: examEndDate || null,
      publishedBy: user.id,
      publishedAt: new Date(),
      isActive: true,
      notificationSent: false
    });
    
    // Generate notification
    await generateTimetableNotification(timetable, user);
    
    // Fetch complete timetable data for response
    const completeTimetable = await ExamTimetable.findByPk(timetable.id, {
      include: [
        {
          model: User,
          as: 'publisher',
          attributes: ['id', 'firstName', 'lastName', 'email']
        },
        {
          model: University,
          as: 'university',
          attributes: ['id', 'name', 'code']
        },
        {
          model: Department,
          as: 'department',
          attributes: ['id', 'name', 'code'],
          required: false
        }
      ]
    });
    
    res.status(201).json({
      success: true,
      message: 'Exam timetable published successfully and notifications sent!',
      data: completeTimetable
    });
    
  } catch (error) {
    // Clean up uploaded file if error occurs
    if (req.file) {
      await fs.unlink(req.file.path).catch(console.error);
    }
    
    console.error('Error publishing exam timetable:', error);
    res.status(500).json({
      success: false,
      message: 'Error publishing exam timetable',
      error: error.message
    });
  }
});

// Download exam timetable PDF
router.get('/:id/download', authenticate, async (req, res) => {
  try {
    const timetableId = req.params.id;
    const user = req.user;
    
    const timetable = await ExamTimetable.findByPk(timetableId, {
      include: [
        {
          model: University,
          as: 'university'
        },
        {
          model: Department,
          as: 'department',
          required: false
        }
      ]
    });
    
    if (!timetable || !timetable.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Timetable not found'
      });
    }
    
    // Check access permissions
    if (timetable.universityId !== user.universityId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }
    
    // Students and Faculty can only access their department's timetables
    if ((user.userType === 'student' || user.userType === 'faculty') && user.departmentId) {
      if (timetable.departmentId && timetable.departmentId !== user.departmentId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. This timetable is not for your department.'
        });
      }
    }
    
    // Check if file exists
    const filePath = timetable.pdfFilePath;
    try {
      await fs.access(filePath);
    } catch {
      return res.status(404).json({
        success: false,
        message: 'Timetable file not found on server'
      });
    }
    
    // Increment download count
    await timetable.increment('downloadCount');
    
    // Send file
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${timetable.pdfFileName}"`);
    res.sendFile(path.resolve(filePath));
    
  } catch (error) {
    console.error('Error downloading timetable:', error);
    res.status(500).json({
      success: false,
      message: 'Error downloading timetable',
      error: error.message
    });
  }
});

// Deactivate exam timetable (Admin only)
router.patch('/:id/deactivate', authenticate, authorize(['admin']), async (req, res) => {
  try {
    const timetableId = req.params.id;
    const user = req.user;
    
    const timetable = await ExamTimetable.findByPk(timetableId);
    
    if (!timetable) {
      return res.status(404).json({
        success: false,
        message: 'Timetable not found'
      });
    }
    
    // Check if admin can modify this timetable
    if (timetable.universityId !== user.universityId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }
    
    await timetable.update({ isActive: false });
    
    res.json({
      success: true,
      message: 'Timetable deactivated successfully'
    });
    
  } catch (error) {
    console.error('Error deactivating timetable:', error);
    res.status(500).json({
      success: false,
      message: 'Error deactivating timetable',
      error: error.message
    });
  }
});

// Get timetable details by ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const timetableId = req.params.id;
    const user = req.user;
    
    const timetable = await ExamTimetable.findByPk(timetableId, {
      include: [
        {
          model: User,
          as: 'publisher',
          attributes: ['id', 'firstName', 'lastName', 'email']
        },
        {
          model: University,
          as: 'university',
          attributes: ['id', 'name', 'code']
        },
        {
          model: Department,
          as: 'department',
          attributes: ['id', 'name', 'code'],
          required: false
        }
      ]
    });
    
    if (!timetable || !timetable.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Timetable not found'
      });
    }
    
    // Check access permissions
    if (timetable.universityId !== user.universityId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }
    
    // Students and Faculty can only access their department's timetables
    if ((user.userType === 'student' || user.userType === 'faculty') && user.departmentId) {
      if (timetable.departmentId && timetable.departmentId !== user.departmentId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. This timetable is not for your department.'
        });
      }
    }
    
    res.json({
      success: true,
      data: timetable
    });
    
  } catch (error) {
    console.error('Error fetching timetable details:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching timetable details',
      error: error.message
    });
  }
});

// Generate notification for published timetable
async function generateTimetableNotification(timetable, publisher) {
  try {
    const yearNames = { 1: 'First Year', 2: 'Second Year', 3: 'Third Year', 4: 'Fourth Year' };
    const examTypeNames = { 
      insem: 'Internal Semester', 
      endsem: 'End Semester', 
      remedial: 'Remedial', 
      special: 'Special' 
    };
    
    const yearName = yearNames[timetable.year];
    const examTypeName = examTypeNames[timetable.examType];
    
    // Create notification for students
    const studentNotification = await Notification.create({
      senderId: publisher.id,
      recipientId: null, // Broadcast
      universityId: timetable.universityId,
      departmentId: timetable.departmentId,
      year: timetable.year,
      targetRole: 'student',
      type: 'announcement',
      priority: 'high',
      title: `📅 ${yearName} ${examTypeName} Exam Timetable Published`,
      message: `The ${yearName} ${examTypeName} exam timetable has been published. Click to view and download the timetable.`,
      actionUrl: `/timetables/${timetable.id}`,
      actionText: 'View Timetable',
      isSent: true,
      sentAt: new Date()
    });
    
    // Create notification for faculty
    const facultyNotification = await Notification.create({
      senderId: publisher.id,
      recipientId: null, // Broadcast
      universityId: timetable.universityId,
      departmentId: timetable.departmentId,
      year: null, // Faculty can see all years
      targetRole: 'faculty',
      type: 'announcement',
      priority: 'medium',
      title: `📅 ${yearName} ${examTypeName} Exam Timetable Published`,
      message: `The ${yearName} ${examTypeName} exam timetable has been published for your reference.`,
      actionUrl: `/timetables/${timetable.id}`,
      actionText: 'View Timetable',
      isSent: true,
      sentAt: new Date()
    });
    
    // Update timetable to mark notification as sent
    await timetable.update({ notificationSent: true });
    
    console.log(`✅ Notifications created for timetable ${timetable.id}`);
    
  } catch (error) {
    console.error('Error generating timetable notifications:', error);
    // Don't throw error as timetable creation should still succeed
  }
}

module.exports = router;
