const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const BulkUploadSession = sequelize.define('BulkUploadSession', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  uploadId: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    comment: 'Unique identifier for the upload session'
  },
  type: {
    type: DataTypes.ENUM('students', 'faculty'),
    allowNull: false,
    comment: 'Type of bulk upload'
  },
  uploadedBy: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'User who uploaded the file'
  },
  fileName: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Original filename'
  },
  status: {
    type: DataTypes.ENUM(
      'pending_review',
      'pending_financial_approval', 
      'approved',
      'rejected',
      'imported',
      'failed'
    ),
    defaultValue: 'pending_review',
    comment: 'Current status of the upload'
  },
  validRows: {
    type: DataTypes.JSONB,
    allowNull: false,
    comment: 'Array of validated rows ready for import'
  },
  invalidRows: {
    type: DataTypes.JSONB,
    allowNull: false,
    comment: 'Array of rows with validation errors'
  },
  financialSummary: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Financial impact summary including scholarship values'
  },
  approvalRequired: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Whether this upload requires financial approval'
  },
  totalScholarshipValue: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    comment: 'Total monetary value of scholarships in this upload'
  },
  totalRecords: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: 'Total number of records in upload'
  },
  validRecords: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: 'Number of valid records'
  },
  invalidRecords: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: 'Number of invalid records'
  },
  importedAt: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'When the import was executed'
  },
  importedBy: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'User who executed the import'
  },
  expiresAt: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    comment: 'When this session expires'
  },
  auditLog: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Detailed audit trail of all actions'
  }
}, {
  indexes: [
    { fields: ['uploadId'] },
    { fields: ['uploadedBy'] },
    { fields: ['status'] },
    { fields: ['approvalRequired'] },
    { fields: ['expiresAt'] }
  ]
});

const FinancialApproval = sequelize.define('FinancialApproval', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  uploadSessionId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'bulk_upload_sessions',
      key: 'id'
    },
    comment: 'Reference to bulk upload session'
  },
  requestedBy: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'User who requested approval'
  },
  approverType: {
    type: DataTypes.ENUM('principal', 'admin', 'finance_head'),
    allowNull: false,
    comment: 'Type of approver required'
  },
  approvedBy: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'User who provided approval'
  },
  status: {
    type: DataTypes.ENUM('pending', 'approved', 'rejected'),
    defaultValue: 'pending',
    comment: 'Approval status'
  },
  comments: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Approval/rejection comments'
  },
  scholarshipValue: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    comment: 'Total scholarship value requiring approval'
  },
  riskLevel: {
    type: DataTypes.ENUM('low', 'medium', 'high', 'critical'),
    allowNull: false,
    comment: 'Risk level based on financial impact'
  },
  approvedAt: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'When approval was granted'
  },
  expiresAt: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: () => new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
    comment: 'When this approval request expires'
  }
}, {
  indexes: [
    { fields: ['uploadSessionId'] },
    { fields: ['requestedBy'] },
    { fields: ['approverType', 'status'] },
    { fields: ['expiresAt'] }
  ]
});

// Associations
BulkUploadSession.belongsTo(require('./User'), { as: 'uploader', foreignKey: 'uploadedBy' });
BulkUploadSession.belongsTo(require('./User'), { as: 'importer', foreignKey: 'importedBy' });
BulkUploadSession.hasMany(FinancialApproval, { as: 'approvals', foreignKey: 'uploadSessionId' });

FinancialApproval.belongsTo(BulkUploadSession, { as: 'session', foreignKey: 'uploadSessionId' });
FinancialApproval.belongsTo(require('./User'), { as: 'requester', foreignKey: 'requestedBy' });
FinancialApproval.belongsTo(require('./User'), { as: 'approver', foreignKey: 'approvedBy' });

module.exports = { BulkUploadSession, FinancialApproval };
