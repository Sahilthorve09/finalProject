const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const JobApplication = sequelize.define('JobApplication', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  studentId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'student_id',
    references: {
      model: 'Users',
      key: 'id'
    },
    comment: 'Reference to student who applied'
  },
  jobId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'job_id',
    references: {
      model: 'Jobs',
      key: 'id'
    },
    comment: 'Reference to the job applied for'
  },
  applicationDate: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
    field: 'application_date',
    comment: 'Date when application was submitted'
  },
  status: {
    type: DataTypes.ENUM('Applied', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Interview Completed', 'Selected', 'Rejected', 'Withdrawn'),
    allowNull: false,
    defaultValue: 'Applied',
    comment: 'Current status of the application'
  },
  coverLetter: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'cover_letter',
    comment: 'Cover letter submitted by student'
  },
  resumeUrl: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'resume_url',
    comment: 'URL to uploaded resume file'
  },
  portfolioUrl: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'portfolio_url',
    comment: 'URL to student portfolio'
  },
  linkedinProfile: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'linkedin_profile',
    comment: 'LinkedIn profile URL'
  },
  githubProfile: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'github_profile',
    comment: 'GitHub profile URL'
  },
  additionalDocuments: {
    type: DataTypes.JSONB,
    allowNull: true,
    field: 'additional_documents',
    comment: 'Array of additional document URLs'
  },
  skillsHighlight: {
    type: DataTypes.JSONB,
    allowNull: true,
    field: 'skills_highlight',
    comment: 'Array of skills student wants to highlight'
  },
  expectedSalary: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    field: 'expected_salary',
    comment: 'Expected salary by student'
  },
  availableFrom: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'available_from',
    comment: 'Date from when student is available'
  },
  noticePeriod: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'notice_period',
    comment: 'Notice period in days (for part-time students)'
  },
  currentCGPA: {
    type: DataTypes.DECIMAL(3, 2),
    allowNull: true,
    field: 'current_cgpa',
    comment: 'Student current CGPA'
  },
  relevantExperience: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'relevant_experience',
    comment: 'Relevant experience or projects'
  },
  whyThisCompany: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'why_this_company',
    comment: 'Why student wants to join this company'
  },
  additionalInfo: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'additional_info',
    comment: 'Any additional information from student'
  },
  // Interview and selection process tracking
  interviewDate: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'interview_date',
    comment: 'Scheduled interview date'
  },
  interviewMode: {
    type: DataTypes.ENUM('In-Person', 'Video Call', 'Phone', 'Online Test'),
    allowNull: true,
    field: 'interview_mode',
    comment: 'Mode of interview'
  },
  interviewNotes: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'interview_notes',
    comment: 'Notes from interview process'
  },
  interviewRating: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'interview_rating',
    validate: {
      min: 1,
      max: 10
    },
    comment: 'Interview rating out of 10'
  },
  technicalScore: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'technical_score',
    validate: {
      min: 0,
      max: 100
    },
    comment: 'Technical assessment score'
  },
  hrRoundScore: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'hr_round_score',
    validate: {
      min: 0,
      max: 100
    },
    comment: 'HR round assessment score'
  },
  finalScore: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'final_score',
    validate: {
      min: 0,
      max: 100
    },
    comment: 'Final assessment score'
  },
  rejectionReason: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'rejection_reason',
    comment: 'Reason for rejection (if applicable)'
  },
  offerDetails: {
    type: DataTypes.JSONB,
    allowNull: true,
    field: 'offer_details',
    comment: 'Job offer details (salary, joining date, etc.)'
  },
  offerAccepted: {
    type: DataTypes.BOOLEAN,
    allowNull: true,
    field: 'offer_accepted',
    comment: 'Whether student accepted the offer'
  },
  offerAcceptanceDate: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'offer_acceptance_date',
    comment: 'Date when offer was accepted/rejected'
  },
  joiningDate: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'joining_date',
    comment: 'Actual joining date'
  },
  // Admin/Placement head tracking
  reviewedBy: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'reviewed_by',
    references: {
      model: 'Users',
      key: 'id'
    },
    comment: 'Admin/placement head who reviewed the application'
  },
  reviewedAt: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'reviewed_at',
    comment: 'When application was reviewed'
  },
  internalNotes: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'internal_notes',
    comment: 'Internal notes for placement team'
  },
  priority: {
    type: DataTypes.ENUM('Low', 'Medium', 'High'),
    allowNull: false,
    defaultValue: 'Medium',
    comment: 'Application priority level'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'is_active',
    comment: 'Whether application is active'
  }
}, {
  indexes: [
    {
      unique: true,
      fields: ['student_id', 'job_id']
    },
    {
      fields: ['student_id']
    },
    {
      fields: ['job_id']
    },
    {
      fields: ['status']
    },
    {
      fields: ['application_date']
    },
    {
      fields: ['interview_date']
    },
    {
      fields: ['reviewed_by']
    },
    {
      fields: ['priority']
    },
    {
      fields: ['status', 'job_id']
    },
    {
      fields: ['application_date', 'status']
    }
  ],
  hooks: {
    beforeCreate: async (application) => {
      // Auto-increment application count in Job model
      const Job = require('./Job');
      await Job.increment('currentApplications', {
        where: { id: application.jobId }
      });
    },
    beforeDestroy: async (application) => {
      // Decrement application count in Job model
      const Job = require('./Job');
      await Job.decrement('currentApplications', {
        where: { id: application.jobId }
      });
    }
  }
});

module.exports = JobApplication;
