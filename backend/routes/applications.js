const express = require('express');
const { Op } = require('sequelize');
const XLSX = require('xlsx');
const router = express.Router();
const { JobApplication, Job, User } = require('../models');
const { auth } = require('../middleware/auth');

// Apply for a job (Students only)
router.post('/', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'student') {
      return res.status(403).json({ success: false, message: 'Student access required' });
    }

    const { jobId, ...applicationData } = req.body;

    // Check if job exists and is still open
    const job = await Job.findOne({
      where: {
        id: jobId,
        status: 'Published',
        isActive: true,
        applicationDeadline: {
          [Op.gte]: new Date()
        }
      }
    });

    if (!job) {
      return res.status(404).json({ 
        success: false, 
        message: 'Job not found or application deadline has passed' 
      });
    }

    // Check if student already applied
    const existingApplication = await JobApplication.findOne({
      where: {
        studentId: req.user.id,
        jobId: jobId
      }
    });

    if (existingApplication) {
      return res.status(400).json({ 
        success: false, 
        message: 'You have already applied for this job' 
      });
    }

    // Check if maximum applications reached
    if (job.maxApplications && job.currentApplications >= job.maxApplications) {
      return res.status(400).json({ 
        success: false, 
        message: 'Maximum number of applications reached for this job' 
      });
    }

    // Create application
    const application = await JobApplication.create({
      studentId: req.user.id,
      jobId: jobId,
      currentCGPA: req.user.currentCGPA || applicationData.currentCGPA,
      ...applicationData
    });

    // Fetch the created application with relations
    const createdApplication = await JobApplication.findByPk(application.id, {
      include: [
        {
          model: Job,
          as: 'job',
          attributes: ['jobTitle', 'companyName', 'applicationDeadline']
        },
        {
          model: User,
          as: 'student',
          attributes: ['firstName', 'lastName', 'email', 'studentId', 'rollNumber']
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully',
      data: createdApplication
    });
  } catch (error) {
    console.error('Error submitting application:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get all applications for a student or all applications for admin
router.get('/', auth, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      status, 
      jobId, 
      studentId,
      sortBy = 'createdAt',
      sortOrder = 'DESC'
    } = req.query;

    const offset = (page - 1) * limit;
    let whereClause = { isActive: true };

    // For students, only show their applications
    if (req.user.userType === 'student') {
      whereClause.studentId = req.user.id;
    } else if (req.user.userType !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    // Add filters
    if (status) whereClause.status = status;
    if (jobId) whereClause.jobId = jobId;
    if (studentId && req.user.userType === 'admin') {
      whereClause.studentId = studentId;
    }

    const applications = await JobApplication.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Job,
          as: 'job',
          attributes: [
            'id', 'jobTitle', 'companyName', 'jobType', 'workMode', 
            'location', 'applicationDeadline', 'status'
          ]
        },
        {
          model: User,
          as: 'student',
          attributes: [
            'id', 'firstName', 'lastName', 'email', 'studentId', 'rollNumber',
            'department', 'year', 'semester', 'personalNumber'
          ]
        },
        {
          model: User,
          as: 'reviewer',
          attributes: ['firstName', 'lastName', 'email'],
          required: false
        }
      ],
      order: [[sortBy, sortOrder]],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json({
      success: true,
      data: {
        applications: applications.rows,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(applications.count / limit),
          totalApplications: applications.count,
          hasNextPage: offset + applications.rows.length < applications.count,
          hasPrevPage: page > 1
        }
      }
    });
  } catch (error) {
    console.error('Error fetching applications:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get single application by ID
router.get('/:id', auth, async (req, res) => {
  try {
    let whereClause = { id: req.params.id, isActive: true };

    // For students, only show their own applications
    if (req.user.userType === 'student') {
      whereClause.studentId = req.user.id;
    }

    const application = await JobApplication.findOne({
      where: whereClause,
      include: [
        {
          model: Job,
          as: 'job',
          include: [{
            model: User,
            as: 'creator',
            attributes: ['firstName', 'lastName', 'email']
          }]
        },
        {
          model: User,
          as: 'student',
          attributes: [
            'id', 'firstName', 'lastName', 'email', 'studentId', 'rollNumber',
            'department', 'year', 'semester', 'personalNumber', 'parentNumber',
            'address', 'dateOfBirth'
          ]
        },
        {
          model: User,
          as: 'reviewer',
          attributes: ['firstName', 'lastName', 'email'],
          required: false
        }
      ]
    });

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    res.json({
      success: true,
      data: application
    });
  } catch (error) {
    console.error('Error fetching application:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Update application status (Admin only)
router.put('/:id/status', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }

    const { status, internalNotes, interviewDate, interviewMode, rejectionReason, offerDetails } = req.body;

    const application = await JobApplication.findByPk(req.params.id);
    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    const updateData = {
      status,
      reviewedBy: req.user.id,
      reviewedAt: new Date()
    };

    if (internalNotes !== undefined) updateData.internalNotes = internalNotes;
    if (interviewDate) updateData.interviewDate = interviewDate;
    if (interviewMode) updateData.interviewMode = interviewMode;
    if (rejectionReason) updateData.rejectionReason = rejectionReason;
    if (offerDetails) updateData.offerDetails = offerDetails;

    await application.update(updateData);

    // Fetch updated application with relations
    const updatedApplication = await JobApplication.findByPk(req.params.id, {
      include: [
        {
          model: Job,
          as: 'job',
          attributes: ['jobTitle', 'companyName']
        },
        {
          model: User,
          as: 'student',
          attributes: ['firstName', 'lastName', 'email']
        }
      ]
    });

    res.json({
      success: true,
      message: 'Application status updated successfully',
      data: updatedApplication
    });
  } catch (error) {
    console.error('Error updating application status:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Update application scores (Admin only)
router.put('/:id/scores', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }

    const { 
      technicalScore, 
      hrRoundScore, 
      finalScore, 
      interviewRating, 
      interviewNotes 
    } = req.body;

    const application = await JobApplication.findByPk(req.params.id);
    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    const updateData = {
      reviewedBy: req.user.id,
      reviewedAt: new Date()
    };

    if (technicalScore !== undefined) updateData.technicalScore = technicalScore;
    if (hrRoundScore !== undefined) updateData.hrRoundScore = hrRoundScore;
    if (finalScore !== undefined) updateData.finalScore = finalScore;
    if (interviewRating !== undefined) updateData.interviewRating = interviewRating;
    if (interviewNotes !== undefined) updateData.interviewNotes = interviewNotes;

    await application.update(updateData);

    res.json({
      success: true,
      message: 'Application scores updated successfully',
      data: application
    });
  } catch (error) {
    console.error('Error updating application scores:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Withdraw application (Students only)
router.put('/:id/withdraw', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'student') {
      return res.status(403).json({ success: false, message: 'Student access required' });
    }

    const application = await JobApplication.findOne({
      where: {
        id: req.params.id,
        studentId: req.user.id,
        isActive: true
      }
    });

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    // Check if application can be withdrawn
    if (['Selected', 'Rejected', 'Withdrawn'].includes(application.status)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Application cannot be withdrawn at this stage' 
      });
    }

    await application.update({
      status: 'Withdrawn'
    });

    res.json({
      success: true,
      message: 'Application withdrawn successfully'
    });
  } catch (error) {
    console.error('Error withdrawing application:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Accept/Reject job offer (Students only)
router.put('/:id/offer-response', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'student') {
      return res.status(403).json({ success: false, message: 'Student access required' });
    }

    const { offerAccepted, joiningDate } = req.body;

    const application = await JobApplication.findOne({
      where: {
        id: req.params.id,
        studentId: req.user.id,
        status: 'Selected',
        isActive: true
      }
    });

    if (!application) {
      return res.status(404).json({ 
        success: false, 
        message: 'Application not found or offer not available' 
      });
    }

    const updateData = {
      offerAccepted,
      offerAcceptanceDate: new Date()
    };

    if (joiningDate) updateData.joiningDate = joiningDate;

    await application.update(updateData);

    res.json({
      success: true,
      message: offerAccepted ? 'Offer accepted successfully' : 'Offer declined',
      data: application
    });
  } catch (error) {
    console.error('Error responding to offer:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get application statistics for a specific job (Admin only)
router.get('/job/:jobId/stats', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }

    const jobId = req.params.jobId;

    const totalApplications = await JobApplication.count({
      where: { jobId, isActive: true }
    });

    const applicationsByStatus = await JobApplication.findAll({
      attributes: [
        'status',
        [JobApplication.sequelize.fn('COUNT', JobApplication.sequelize.col('id')), 'count']
      ],
      where: { jobId, isActive: true },
      group: ['status']
    });

    // Average scores
    const averageScores = await JobApplication.findOne({
      attributes: [
        [JobApplication.sequelize.fn('AVG', JobApplication.sequelize.col('technicalScore')), 'avgTechnicalScore'],
        [JobApplication.sequelize.fn('AVG', JobApplication.sequelize.col('hrRoundScore')), 'avgHRScore'],
        [JobApplication.sequelize.fn('AVG', JobApplication.sequelize.col('finalScore')), 'avgFinalScore'],
        [JobApplication.sequelize.fn('AVG', JobApplication.sequelize.col('interviewRating')), 'avgInterviewRating']
      ],
      where: { jobId, isActive: true }
    });

    // Applications by department
    const applicationsByDepartment = await JobApplication.findAll({
      attributes: [
        [JobApplication.sequelize.col('student.department'), 'department'],
        [JobApplication.sequelize.fn('COUNT', JobApplication.sequelize.col('JobApplication.id')), 'count']
      ],
      where: { jobId, isActive: true },
      include: [{
        model: User,
        as: 'student',
        attributes: []
      }],
      group: ['student.department']
    });

    res.json({
      success: true,
      data: {
        totalApplications,
        applicationsByStatus,
        averageScores,
        applicationsByDepartment
      }
    });
  } catch (error) {
    console.error('Error fetching job application stats:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Export applications to Excel (Admin only)
router.get('/export/excel', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }

    const { jobId, status } = req.query;
    let whereClause = { isActive: true };
    
    if (jobId) whereClause.jobId = jobId;
    if (status) whereClause.status = status;

    // Fetch all applications with detailed information
    const applications = await JobApplication.findAll({
      where: whereClause,
      include: [
        {
          model: Job,
          as: 'job',
          attributes: [
            'id', 'jobTitle', 'companyName', 'jobType', 'workMode', 
            'location', 'salaryMin', 'salaryMax', 'currency', 'applicationDeadline'
          ]
        },
        {
          model: User,
          as: 'student',
          attributes: [
            'firstName', 'lastName', 'email', 'studentId', 'rollNumber',
            'department', 'year', 'semester', 'personalNumber', 'parentNumber',
            'address', 'dateOfBirth'
          ]
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    // Prepare data for Excel
    const excelData = applications.map(app => {
      const student = app.student || {};
      const job = app.job || {};
      
      return {
        'Application ID': app.id,
        'Job Title': job.jobTitle,
        'Company': job.companyName,
        'Job Type': job.jobType,
        'Work Mode': job.workMode,
        'Location': job.location,
        'Salary Range': job.salaryMin && job.salaryMax ? 
          `${job.salaryMin} - ${job.salaryMax} ${job.currency}` : 'Not specified',
        'Student Name': `${student.firstName || ''} ${student.lastName || ''}`.trim(),
        'Student ID': student.studentId,
        'Roll Number': student.rollNumber,
        'Email': student.email,
        'Department': student.department,
        'Year': student.year,
        'Semester': student.semester,
        'Personal Phone': student.personalNumber,
        'Parent Phone': student.parentNumber,
        'Address': student.address,
        'Date of Birth': student.dateOfBirth ? new Date(student.dateOfBirth).toLocaleDateString() : '',
        'Application Status': app.status,
        'Applied Date': new Date(app.applicationDate).toLocaleDateString(),
        'Current CGPA': app.currentCGPA,
        'Expected Salary': app.expectedSalary ? `${app.expectedSalary} ${job.currency || 'INR'}` : '',
        'Available From': app.availableFrom ? new Date(app.availableFrom).toLocaleDateString() : '',
        'Cover Letter': app.coverLetter || '',
        'Resume URL': app.resumeUrl || '',
        'Portfolio URL': app.portfolioUrl || '',
        'LinkedIn Profile': app.linkedinProfile || '',
        'GitHub Profile': app.githubProfile || '',
        'Relevant Experience': app.relevantExperience || '',
        'Why This Company': app.whyThisCompany || '',
        'Interview Date': app.interviewDate ? new Date(app.interviewDate).toLocaleDateString() : '',
        'Interview Mode': app.interviewMode || '',
        'Technical Score': app.technicalScore || '',
        'HR Round Score': app.hrRoundScore || '',
        'Final Score': app.finalScore || '',
        'Interview Rating': app.interviewRating || '',
        'Interview Notes': app.interviewNotes || '',
        'Rejection Reason': app.rejectionReason || '',
        'Offer Accepted': app.offerAccepted === true ? 'Yes' : app.offerAccepted === false ? 'No' : '',
        'Joining Date': app.joiningDate ? new Date(app.joiningDate).toLocaleDateString() : '',
        'Priority': app.priority,
        'Internal Notes': app.internalNotes || ''
      };
    });

    // Create workbook and worksheet
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(excelData);
    
    // Auto-width columns
    const colWidths = [];
    const headers = Object.keys(excelData[0] || {});
    headers.forEach((header, i) => {
      const maxLength = Math.max(
        header.length,
        ...excelData.map(row => String(row[header] || '').length)
      );
      colWidths[i] = { width: Math.min(50, Math.max(10, maxLength + 2)) };
    });
    ws['!cols'] = colWidths;
    
    // Add worksheet to workbook
    const sheetName = jobId ? `Job_${jobId}_Applications` : 'All_Applications';
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    
    // Generate Excel file buffer
    const excelBuffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    
    // Set response headers for file download
    const fileName = `job_applications_${new Date().toISOString().split('T')[0]}.xlsx`;
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Length', excelBuffer.length);
    
    // Send the Excel file
    res.send(excelBuffer);
    
  } catch (error) {
    console.error('Error exporting applications to Excel:', error);
    res.status(500).json({ success: false, message: 'Error exporting applications', error: error.message });
  }
});

module.exports = router;
