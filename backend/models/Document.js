const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Document = sequelize.define('Document', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  fileName: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'file_name',
    comment: 'Generated unique filename on server'
  },
  originalName: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'original_name',
    comment: 'Original filename uploaded by user'
  },
  filePath: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'file_path',
    comment: 'Relative path to file from uploads directory'
  },
  fileSize: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'file_size',
    comment: 'File size in bytes'
  },
  mimeType: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'mime_type',
    comment: 'MIME type of the file'
  },
  fileExtension: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'file_extension',
    comment: 'File extension (e.g., .jpg, .pdf)'
  },
  category: {
    type: DataTypes.ENUM(
      'profile_picture', 
      'assignment', 
      'study_material', 
      'resume', 
      'certificate', 
      'transcript', 
      'document', 
      'timetable',
      'other'
    ),
    allowNull: false,
    defaultValue: 'other'
  },
  uploadedById: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'uploaded_by_id',
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'ID of user who uploaded the file'
  },
  associatedEntityType: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'associated_entity_type',
    comment: 'Type of entity this file is associated with (User, Assignment, etc.)'
  },
  associatedEntityId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'associated_entity_id',
    comment: 'ID of the associated entity'
  },
  isPublic: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'is_public',
    comment: 'Whether the file is publicly accessible'
  },
  downloadCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    field: 'download_count',
    comment: 'Number of times file has been downloaded'
  },
  lastAccessedAt: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'last_accessed_at',
    comment: 'Last time file was accessed/downloaded'
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Optional description of the file'
  },
  tags: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Array of tags for better organization'
  },
  metadata: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Additional metadata specific to file type'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'is_active',
    comment: 'Whether the file record is active'
  },
  expiresAt: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'expires_at',
    comment: 'Optional expiration date for temporary files'
  }
}, {
  tableName: 'documents',
  timestamps: true,
  indexes: [
    {
      fields: ['uploaded_by_id']
    },
    {
      fields: ['category']
    },
    {
      fields: ['associated_entity_type', 'associated_entity_id']
    },
    {
      fields: ['is_active']
    },
    {
      fields: ['expires_at']
    }
  ]
});

// Instance methods
Document.prototype.incrementDownloadCount = async function() {
  return await this.update({
    downloadCount: this.downloadCount + 1,
    lastAccessedAt: new Date()
  });
};

Document.prototype.isExpired = function() {
  return this.expiresAt && new Date() > this.expiresAt;
};

Document.prototype.getFileUrl = function() {
  // This can be customized based on your file serving setup
  return `/api/files/download/${this.id}`;
};

Document.prototype.toJSON = function() {
  const values = Object.assign({}, this.get());
  // Add computed properties
  values.fileUrl = this.getFileUrl();
  values.isExpired = this.isExpired();
  return values;
};

module.exports = Document;
