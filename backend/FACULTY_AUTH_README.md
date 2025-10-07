# Faculty Authentication System

## Overview

The Faculty Authentication System provides enhanced security for faculty login and authentication in the UniSpider system. It uses a separate database dedicated to faculty authentication with advanced security features.

## Features

### 🔐 Enhanced Security
- **Account Lockout Protection**: 5 failed attempts = 30-minute lockout
- **Password Complexity**: Enforced strong password requirements
- **Session Management**: JWT tokens with refresh token support
- **Audit Logging**: Complete audit trail of authentication events
- **Login History**: Track last 10 login attempts with IP addresses

### 🛡️ Security Monitoring
- **Failed Login Tracking**: Monitor and log all failed login attempts
- **IP Address Logging**: Track login locations for security analysis
- **Account Status Monitoring**: Real-time account lockout and status tracking
- **Two-Factor Authentication Ready**: Infrastructure prepared for 2FA implementation

### 👥 Role-Based Access
- **Principal**: Full system access and faculty management
- **HOD**: Department-specific faculty management
- **Faculty**: Standard faculty permissions

## Database Configuration

### Environment Variables

Add these to your `.env` file:

```env
# Faculty Authentication Database Configuration (MySQL)
FACULTY_AUTH_DB_HOST=localhost
FACULTY_AUTH_DB_PORT=3306
FACULTY_AUTH_DB_NAME=faculty_auth_db
FACULTY_AUTH_DB_USER=root
FACULTY_AUTH_DB_PASSWORD=root
```

### Database Setup

1. **Create the faculty authentication database:**
   ```sql
   CREATE DATABASE faculty_auth_db;
   ```

2. **Run the initialization script:**
   ```bash
   npm run init:faculty-auth
   ```

   This script will:
   - Create the database schema
   - Migrate existing faculty data
   - Set up security configurations
   - Display migration summary

## API Endpoints

### Public Endpoints

#### Faculty Login
```http
POST /api/faculty-auth/login
```

**Request Body:**
```json
{
  "email": "faculty@university.edu",
  "password": "userpassword"
}
```

**Or with Employee ID:**
```json
{
  "employeeId": "CSE-24-001",
  "password": "userpassword"
}
```

**Response:**
```json
{
  "message": "Login successful",
  "faculty": {
    "facultyId": 1,
    "email": "faculty@university.edu",
    "employeeId": "CSE-24-001",
    "facultyRole": "faculty",
    "mustChangePassword": false
  },
  "accessToken": "jwt_access_token",
  "refreshToken": "jwt_refresh_token",
  "tokenExpiry": "2024-01-01T12:00:00.000Z"
}
```

#### Refresh Token
```http
POST /api/faculty-auth/refresh-token
```

**Request Body:**
```json
{
  "refreshToken": "jwt_refresh_token"
}
```

### Protected Endpoints

#### Faculty Logout
```http
POST /api/faculty-auth/logout
Authorization: Bearer <access_token>
```

#### Change Password
```http
POST /api/faculty-auth/change-password
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "currentPassword": "oldpassword",
  "newPassword": "NewPassword123"
}
```

#### Get Faculty Profile
```http
GET /api/faculty-auth/profile
Authorization: Bearer <access_token>
```

### Admin Endpoints

#### Unlock Faculty Account
```http
POST /api/faculty-auth/unlock/:facultyId
Authorization: Bearer <admin_token>
```

#### Get Faculty Security Info
```http
GET /api/faculty-auth/security/:facultyId
Authorization: Bearer <admin_token>
```

## Security Features

### Account Lockout Policy
- **Maximum Failed Attempts**: 5
- **Lockout Duration**: 30 minutes
- **Automatic Reset**: Failed attempts reset on successful login

### Password Requirements
- Minimum 6 characters
- Must contain uppercase letter
- Must contain lowercase letter
- Must contain at least one number

### Rate Limiting
- **Login Attempts**: 5 attempts per 15 minutes per IP
- **Password Changes**: 3 changes per hour per IP

### Audit Logging
All security events are logged including:
- Successful logins
- Failed login attempts
- Password changes
- Account lockouts
- Administrative actions

## Integration

### Adding to Your Express App

```javascript
const facultyAuthRoutes = require('./routes/facultyAuth');
app.use('/api/faculty-auth', facultyAuthRoutes);
```

### Middleware Integration

The system integrates with your existing auth middleware. Update your authentication middleware to support faculty auth tokens:

```javascript
// In your auth middleware
const FacultyAuth = require('./models/FacultyAuth');

// Verify token and check if it's from faculty auth system
const facultyAuth = await FacultyAuth.findOne({ 
  where: { sessionToken: token } 
});
```

## Migration from Existing System

The initialization script automatically migrates existing faculty data:

1. **Preserves Existing Data**: All current faculty accounts are preserved
2. **Password Migration**: Existing hashed passwords are transferred
3. **Role Mapping**: Faculty roles are correctly mapped
4. **Permission Setup**: Appropriate permissions are assigned based on roles

## Monitoring and Maintenance

### View Database Statistics
```bash
node scripts/initFacultyAuthDB.js --info
```

### Monitor Security Events
Check the `auditLog` field in the `FacultyAuth` table for security events:

```sql
SELECT 
  email, 
  lastLogin, 
  failedLoginAttempts, 
  isLocked,
  JSON_EXTRACT(auditLog, '$[0]') as lastEvent
FROM FacultyAuths 
WHERE isActive = 1;
```

### Unlock Accounts
Use the admin endpoint or directly in the database:

```sql
UPDATE FacultyAuths 
SET isLocked = 0, failedLoginAttempts = 0, lockoutUntil = NULL 
WHERE id = <faculty_auth_id>;
```

## Best Practices

### For Administrators
1. **Regular Monitoring**: Check for locked accounts and suspicious activity
2. **Password Policy**: Enforce regular password changes for sensitive roles
3. **Access Review**: Periodically review faculty permissions and roles
4. **Backup Strategy**: Ensure both main and auth databases are backed up

### For Developers
1. **Error Handling**: Always handle auth errors gracefully
2. **Token Management**: Implement proper token refresh logic
3. **Rate Limiting**: Use appropriate rate limiting for your application
4. **Logging**: Log security events for monitoring and debugging

### For Faculty Users
1. **Strong Passwords**: Use complex passwords with mixed case, numbers, and symbols
2. **Secure Logout**: Always log out when finished
3. **Report Issues**: Report suspicious activity or login issues immediately
4. **Password Changes**: Change passwords regularly and never share them

## Troubleshooting

### Common Issues

**Database Connection Errors**
- Verify database credentials in `.env`
- Ensure MySQL server is running
- Check database exists and user has permissions

**Migration Failures**
- Ensure main database connection is working
- Check for existing faculty data conflicts
- Verify all required fields are present

**Authentication Failures**
- Check token expiry and refresh logic
- Verify password complexity requirements
- Ensure account is not locked

**Rate Limiting Issues**
- Adjust rate limits for your environment
- Consider IP whitelisting for admin users
- Monitor rate limit violations

### Support

For technical support or questions about the faculty authentication system:

1. Check the audit logs for security-related issues
2. Verify database connections and migrations
3. Review the API documentation for proper endpoint usage
4. Monitor system logs for detailed error information

## Future Enhancements

### Planned Features
- **Two-Factor Authentication**: SMS and app-based 2FA
- **Single Sign-On (SSO)**: Integration with university SSO systems
- **Advanced Analytics**: Login patterns and security analytics
- **Mobile Authentication**: Mobile app integration support
- **Biometric Support**: Fingerprint and face recognition ready

### Security Improvements
- **Device Fingerprinting**: Track and manage known devices
- **Geolocation Monitoring**: Alert on unusual login locations
- **Behavioral Analytics**: Detect unusual login patterns
- **Advanced Threat Detection**: AI-powered security monitoring