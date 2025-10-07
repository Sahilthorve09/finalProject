const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Job = sequelize.define('Job', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  jobTitle: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'job_title',
    comment: 'Job position title'
  },
  companyName: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'company_name',
    comment: 'Name of the hiring company'
  },
  companyLogo: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'company_logo',
    comment: 'URL to company logo image'
  },
  jobType: {
    type: DataTypes.ENUM('Internship', 'Full-Time', 'Part-Time', 'Contract'),
    allowNull: false,
    defaultValue: 'Full-Time',
    field: 'job_type',
    comment: 'Type of job opportunity'
  },
  workMode: {
    type: DataTypes.ENUM('Remote', 'On-Site', 'Hybrid'),
    allowNull: false,
    defaultValue: 'On-Site',
    field: 'work_mode',
    comment: 'Work arrangement mode'
  },
  location: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'Job location (city, state, country)'
  },
  jobDescription: {
    type: DataTypes.TEXT,
    allowNull: false,
    field: 'job_description',
    comment: 'Detailed job description'
  },
  responsibilities: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Key responsibilities and duties'
  },
  requiredSkills: {
    type: DataTypes.JSONB,
    allowNull: false,
    field: 'required_skills',
    comment: 'Array of required technical skills'
  },
  preferredSkills: {
    type: DataTypes.JSONB,
    allowNull: true,
    field: 'preferred_skills',
    comment: 'Array of preferred/nice-to-have skills'
  },
  qualifications: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Educational and experience qualifications'
  },
  eligibleDepartments: {
    type: DataTypes.JSONB,
    allowNull: true,
    field: 'eligible_departments',
    comment: 'Array of eligible department codes'
  },
  eligibleYears: {
    type: DataTypes.JSONB,
    allowNull: true,
    field: 'eligible_years',
    comment: 'Array of eligible academic years'
  },
  minCGPA: {
    type: DataTypes.DECIMAL(3, 2),
    allowNull: true,
    field: 'min_cgpa',
    comment: 'Minimum CGPA requirement'
  },
  salaryMin: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    field: 'salary_min',
    comment: 'Minimum salary offered'
  },
  salaryMax: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    field: 'salary_max',
    comment: 'Maximum salary offered'
  },
  currency: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'INR',
    comment: 'Salary currency (INR, USD, etc.)'
  },
  applicationDeadline: {
    type: DataTypes.DATE,
    allowNull: false,
    field: 'application_deadline',
    comment: 'Last date to apply for the job'
  },
  interviewProcess: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'interview_process',
    comment: 'Description of the interview process'
  },
  contactEmail: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'contact_email',
    comment: 'Contact email for queries'
  },
  contactPhone: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'contact_phone',
    comment: 'Contact phone number'
  },
  jobUrl: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'job_url',
    comment: 'External job posting URL'
  },
  maxApplications: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: null,
    field: 'max_applications',
    comment: 'Maximum number of applications accepted'
  },
  currentApplications: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    field: 'current_applications',
    comment: 'Current number of applications received'
  },
  status: {
    type: DataTypes.ENUM('Draft', 'Published', 'Closed', 'Cancelled'),
    allowNull: false,
    defaultValue: 'Draft',
    comment: 'Job posting status'
  },
  priority: {
    type: DataTypes.ENUM('Low', 'Medium', 'High', 'Urgent'),
    allowNull: false,
    defaultValue: 'Medium',
    comment: 'Job posting priority'
  },
  featured: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
    comment: 'Whether job is featured/highlighted'
  },
  createdBy: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'created_by',
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'User who created the job posting (placement head)'
  },
  updatedBy: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'updated_by',
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'User who last updated the job posting'
  },
  publishedAt: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'published_at',
    comment: 'When the job was published'
  },
  closedAt: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'closed_at',
    comment: 'When the job posting was closed'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'is_active',
    comment: 'Whether job posting is currently active'
  }
}, {
  indexes: [
    {
      fields: ['job_type']
    },
    {
      fields: ['work_mode']
    },
    {
      fields: ['location']
    },
    {
      fields: ['application_deadline']
    },
    {
      fields: ['status']
    },
    {
      fields: ['featured']
    },
    {
      fields: ['created_by']
    },
    {
      fields: ['published_at']
    },
    {
      fields: ['job_type', 'status']
    },
    {
      fields: ['application_deadline', 'status']
    }
  ],
  hooks: {
    beforeUpdate: async (job) => {
      // Automatically close job if deadline has passed
      if (job.applicationDeadline && new Date() > job.applicationDeadline && job.status === 'Published') {
        job.status = 'Closed';
        job.closedAt = new Date();
      }
    },
    beforeCreate: async (job) => {
      // Set published timestamp if status is Published
      if (job.status === 'Published') {
        job.publishedAt = new Date();
      }
    }
  }
});

module.exports = Job;
