# File Management System - UniSpider Backend

## Overview

This document describes the comprehensive file management system integrated into the UniSpider backend. The system provides robust handling of unstructured data including profile pictures, assignments, study materials, documents, and other file types.

## Features

### ✅ Complete Implementation

- **Document Model**: Comprehensive metadata storage for all files
- **Profile Picture Support**: Users can upload and manage profile pictures
- **Multiple File Types**: Support for images, PDFs, documents, assignments
- **File Categories**: Organized storage by category (profile_picture, assignment, study_material, etc.)
- **Security**: Role-based access control and file permissions
- **Storage Management**: Organized directory structure and file cleanup
- **Download Tracking**: Track file download counts and access history
- **File Expiration**: Support for temporary files with expiration dates
- **Bulk Operations**: Multiple file uploads and admin management tools

## File Structure

```
backend/
├── models/
│   └── Document.js                    # Document metadata model
├── middleware/
│   └── fileUploadMiddleware.js        # Enhanced file upload middleware
├── controllers/
│   └── fileController.js              # File management controller
├── routes/
│   ├── files.js                       # File management routes
│   └── users.js                       # Updated with profile picture routes
├── scripts/
│   ├── migrations/
│   │   └── addDocumentManagement.js   # Database migration
│   └── testFileManagement.js          # Test suite
└── uploads/                           # File storage directory
    ├── profile-pictures/
    ├── documents/
    ├── assignments/
    ├── study-materials/
    ├── certificates/
    ├── resumes/
    ├── transcripts/
    └── timetables/
```

## Database Schema

### Documents Table

```sql
CREATE TABLE documents (
  id SERIAL PRIMARY KEY,
  file_name VARCHAR(255) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  file_size INTEGER NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_extension VARCHAR(10) NOT NULL,
  category VARCHAR(50) NOT NULL DEFAULT 'other',
  uploaded_by_id INTEGER NOT NULL,
  associated_entity_type VARCHAR(50),
  associated_entity_id INTEGER,
  is_public BOOLEAN DEFAULT FALSE,
  download_count INTEGER DEFAULT 0,
  last_accessed_at TIMESTAMP,
  description TEXT,
  tags JSONB,
  metadata JSONB,
  is_active BOOLEAN DEFAULT TRUE,
  expires_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  FOREIGN KEY (uploaded_by_id) REFERENCES users(id)
);
```

### Users Table Updates

```sql
ALTER TABLE users ADD COLUMN profile_picture_id INTEGER;
ALTER TABLE users ADD CONSTRAINT fk_users_profile_picture 
  FOREIGN KEY (profile_picture_id) REFERENCES documents(id);
```

## API Endpoints

### File Management Routes (`/api/files`)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/upload` | Upload single document | Yes |
| POST | `/upload-multiple` | Upload multiple documents | Yes |
| POST | `/upload-assignment` | Upload assignment file | Yes |
| GET | `/download/:id` | Download file by ID | Yes |
| GET | `/:id` | Get file information | Yes |
| PUT | `/:id` | Update file metadata | Yes (Owner/Admin) |
| DELETE | `/:id` | Delete file | Yes (Owner/Admin) |
| GET | `/user/my-documents` | Get current user's files | Yes |
| GET | `/user/:userId/documents` | Get user's files | Yes (Admin/Own) |
| GET | `/admin/all-documents` | Get all documents | Admin |
| GET | `/admin/statistics` | Get file statistics | Admin |
| POST | `/admin/cleanup-expired` | Clean expired files | Admin |

### User Profile Routes (`/api/users`)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/:id/profile-picture` | Upload profile picture | Yes (Own/Admin) |
| GET | `/:id/profile` | Get user profile with picture | Yes |
| DELETE | `/:id/profile-picture` | Delete profile picture | Yes (Own/Admin) |

## File Categories

- `profile_picture` - User profile pictures
- `assignment` - Assignment files
- `study_material` - Study materials and notes
- `resume` - User resumes
- `certificate` - Certificates and achievements
- `transcript` - Academic transcripts
- `document` - General documents
- `timetable` - Exam timetables
- `other` - Miscellaneous files

## File Type Support

### Images (Profile Pictures)
- JPEG/JPG
- PNG
- GIF
- WebP
- Max size: 5MB

### Documents
- PDF
- Microsoft Word (DOC, DOCX)
- Microsoft PowerPoint (PPT, PPTX)
- Microsoft Excel (XLS, XLSX)
- Text files (TXT)
- Images (JPG, PNG)
- Max size: 10MB

### Assignments
- PDF
- Microsoft Word (DOC, DOCX)
- Text files (TXT)
- Max size: 50MB

## Usage Examples

### Upload Profile Picture

```javascript
// Frontend example
const formData = new FormData();
formData.append('profilePicture', fileInput.files[0]);

const response = await fetch('/api/users/123/profile-picture', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`
  },
  body: formData
});
```

### Upload Document

```javascript
const formData = new FormData();
formData.append('document', file);
formData.append('category', 'study_material');
formData.append('description', 'Course notes for Computer Science');
formData.append('tags', JSON.stringify(['notes', 'cs', 'semester-5']));
formData.append('isPublic', 'false');

const response = await fetch('/api/files/upload', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`
  },
  body: formData
});
```

### Get User Profile with Picture

```javascript
const response = await fetch('/api/users/123/profile', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

const profile = await response.json();
console.log(profile.data.profilePicture?.fileUrl);
```

## Security Features

1. **Authentication Required**: All file operations require valid JWT token
2. **Role-Based Access**: Different permissions for admin, faculty, and students
3. **File Ownership**: Users can only manage their own files (except admins)
4. **Public/Private Files**: Configurable file visibility
5. **File Type Validation**: Strict MIME type and extension checking
6. **Size Limits**: Configurable file size restrictions
7. **Secure File Names**: Generated unique filenames to prevent conflicts

## Installation & Setup

### 1. Run Database Migration

```bash
# Run the migration script
node scripts/migrations/addDocumentManagement.js
```

### 2. Install Dependencies (if needed)

```bash
# Dependencies should already be available
# multer, crypto, form-data are used
npm install
```

### 3. Start the Server

```bash
npm run dev
```

### 4. Test the System

```bash
# Run the test suite
node scripts/testFileManagement.js
```

## Configuration

### Environment Variables

Add to your `.env` file:

```env
# File upload settings
MAX_FILE_SIZE_MB=10
MAX_PROFILE_PICTURE_SIZE_MB=5
MAX_ASSIGNMENT_SIZE_MB=50
UPLOAD_DIR=./uploads
```

### Storage Configuration

The system creates organized directories:

- `uploads/profile-pictures/` - User profile pictures
- `uploads/documents/` - General documents
- `uploads/assignments/` - Assignment files
- `uploads/study-materials/` - Study materials
- `uploads/certificates/` - Certificates
- `uploads/resumes/` - User resumes
- `uploads/transcripts/` - Academic transcripts
- `uploads/timetables/` - Exam timetables

## Maintenance

### File Cleanup

```bash
# Clean expired files (admin endpoint)
POST /api/files/admin/cleanup-expired
```

### Database Maintenance

```sql
-- Clean up inactive document records
DELETE FROM documents WHERE is_active = false AND created_at < NOW() - INTERVAL '30 days';

-- Update file statistics
UPDATE documents SET download_count = 0 WHERE last_accessed_at < NOW() - INTERVAL '90 days';
```

### Storage Monitoring

Monitor disk usage in the uploads directory:

```bash
# Check storage usage
du -sh uploads/
du -sh uploads/*/
```

## Error Handling

The system includes comprehensive error handling:

- File size limits
- Invalid file types
- Missing authentication
- Permission denied
- File not found
- Server errors

All errors return standardized JSON responses:

```json
{
  "success": false,
  "message": "Error description",
  "error": "Detailed error message"
}
```

## Performance Considerations

1. **File Streaming**: Large files are streamed for download
2. **Indexing**: Database indexes on frequently queried fields
3. **Pagination**: Document listings are paginated
4. **Lazy Loading**: Profile pictures loaded on demand
5. **Cleanup**: Regular cleanup of expired files

## Future Enhancements

Potential improvements for future versions:

1. **Cloud Storage**: Integration with AWS S3, Google Cloud Storage
2. **Image Processing**: Automatic resizing and compression
3. **Virus Scanning**: File security scanning
4. **Version Control**: File versioning system
5. **Advanced Search**: Full-text search in documents
6. **Thumbnail Generation**: Preview thumbnails for documents
7. **Bulk Operations**: Bulk file management tools
8. **File Sharing**: Secure file sharing with external users

## Support

For questions or issues:

1. Check the test script: `scripts/testFileManagement.js`
2. Review the migration script: `scripts/migrations/addDocumentManagement.js`
3. Check server logs for detailed error information
4. Verify database connections and permissions

## License

This file management system is part of the UniSpider backend project.
