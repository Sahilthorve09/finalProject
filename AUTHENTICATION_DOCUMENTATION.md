# Ubispider - Authentication & Role-Based Access Control (RBAC) Documentation

## Executive Summary

Ubispider is a university management system built with **Node.js/Express** backend and **PostgreSQL** database, implementing a multi-tier **Role-Based Access Control (RBAC)** system. The authentication uses **JWT (JSON Web Tokens)** with bcrypt password hashing and includes advanced security features like rate limiting, account lockout, login history tracking, and audit logging.

---

## 1. TECHNOLOGY STACK

### Backend Technologies
- **Runtime**: Node.js
- **Framework**: Express.js (v5.1.0)
- **Database**: PostgreSQL
- **ORM**: Sequelize (v6.37.7)
- **Authentication**: JWT (jsonwebtoken v9.0.2)
- **Password Hashing**: bcryptjs (v3.0.2)
- **Security**: 
  - Helmet (v8.1.0) - HTTP headers security
  - express-rate-limit (v8.1.0) - DDoS protection
  - CORS (v2.8.5) - Cross-origin resource sharing
- **Input Validation**: express-validator (v7.2.1)

### Key Dependencies
```json
{
  "express": "^5.1.0",
  "sequelize": "^6.37.7",
  "jsonwebtoken": "^9.0.2",
  "bcryptjs": "^3.0.2",
  "helmet": "^8.1.0",
  "express-rate-limit": "^8.1.0",
  "cors": "^2.8.5",
  "express-validator": "^7.2.1",
  "dotenv": "^16.4.5",
  "pg": "^8.12.0",
  "pg-hstore": "^2.3.4"
}
```

---

## 2. USER ROLES & HIERARCHICAL STRUCTURE

The system implements a **three-tier user hierarchy**:

### 2.1 User Types (Primary Role)
1. **Admin** - System administrator
2. **Faculty** - Educational staff with sub-roles
3. **Student** - Enrolled students

### 2.2 Faculty Sub-Roles (Hierarchical)
The `facultyRole` field defines sub-roles within the faculty user type:

| Role | Level | Permissions | Scope |
|------|-------|-------------|-------|
| **Principal** | 1 (Highest) | Full system access, can manage all faculty, all departments | Institution-wide |
| **HOD** (Head of Department) | 2 | Manage faculty in their department, view department operations | Department-specific |
| **Faculty** | 3 (Lowest) | Teach, manage courses/students in assigned courses | Course-specific |

### 2.3 User Model Structure
```javascript
{
  userType: ENUM('admin', 'faculty', 'student'),
  facultyRole: ENUM('principal', 'hod', 'faculty'),  // Only for faculty users
  universityId: INTEGER (references universities table),
  departmentId: INTEGER (references departments table),
  assignedDepartments: JSONB (array of department IDs),
  canManageFaculty: BOOLEAN (permission flag),
  // ... other fields
}
```

---

## 3. AUTHENTICATION FLOW

### 3.1 Registration Flow
```
User Registration Request
    ↓
Validate Input (email, password, university code)
    ↓
Check Email Uniqueness
    ↓
Determine User Type from University Code
    ↓
Create User with Hashed Password
    ↓
Generate JWT Token
    ↓
Return User Data + Token
```

**Key Features:**
- Self-registration creates **default 'student' role**
- Faculty accounts created only by Admin/Principal/HOD
- Email uniqueness enforced at database level

### 3.2 Login Flow
```
Login Request (email + password)
    ↓
Find User in Database
    ↓
Verify Account Status (isActive)
    ↓
Compare Password with Bcrypt Hash
    ↓
Check Password Change Requirement
    ↓
Update Last Login Timestamp
    ↓
Generate JWT Token
    ↓
Return Token + User Data (Role-Specific)
```

**Password Change Requirement:**
- Faculty members can be flagged with `mustChangePassword: true`
- On login, if true, returns `PASSWORD_CHANGE_REQUIRED` status
- Temporary token generated for password change flow
- Password must be 6+ characters

### 3.3 JWT Token Structure
```javascript
// Token Generation
const token = jwt.sign(
  { userId }, 
  process.env.JWT_SECRET, 
  { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
);

// Token Verification
const decoded = jwt.verify(token, process.env.JWT_SECRET);
// Returns: { userId, iat, exp }
```

**Configuration:**
- **Secret**: `process.env.JWT_SECRET`
- **Expiry**: `process.env.JWT_EXPIRES_IN` (default: 24 hours)

---

## 4. SECURITY LAYERS

### 4.1 Middleware Security Stack

#### **CORS Configuration**
```javascript
corsOptions = {
  origin: [
    'http://localhost:5173',    // Dev frontend 1
    'http://localhost:5174',    // Dev frontend 2
    process.env.FRONTEND_URL    // Production
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}
```

#### **Helmet Security Headers**
- Sets HTTP security headers to prevent common attacks
- Enables:
  - X-Frame-Options (clickjacking)
  - X-Content-Type-Options (MIME sniffing)
  - Content-Security-Policy (XSS)
  - HSTS (SSL/TLS enforcement)

#### **Rate Limiting**
```javascript
// General Limiter
windowMs: 15 * 60 * 1000    // 15 minutes
max: 100 requests           // Per IP

// Auth Limiter (Stricter)
windowMs: 15 * 60 * 1000    // 15 minutes
max: 5 attempts             // Per IP
```
**Purpose**: Prevent brute force attacks

### 4.2 Password Security

#### **Hashing Algorithm**
```javascript
// Bcrypt with 12 salt rounds
const salt = await bcrypt.genSalt(12);
const hash = await bcrypt.hash(password, salt);
```
- Industry standard salt rounds: 10-12
- Uses **bcryptjs** (v3.0.2)
- Automatic hashing on create/update via Sequelize hooks

#### **Password Validation Rules**
- Minimum 6 characters
- Hashed before storage (never plain text)
- Compared using bcrypt.compare() on login

### 4.3 Token Authentication Middleware

```javascript
authenticateToken = async (req, res, next) => {
  1. Extract token from Authorization header (Bearer token)
  2. Verify JWT signature with JWT_SECRET
  3. Retrieve user from database by decoded userId
  4. Check user exists and isActive = true
  5. Attach user object to req.user
  6. Call next()
}

// Error Handling
- TokenExpiredError → 401 'Token expired'
- JsonWebTokenError → 401 'Invalid token'
- Database error → 500 'Authentication failed'
```

### 4.4 Authorization Middleware (Role-Based)

```javascript
authorize = (...roles) => {
  1. Check req.user exists (must call authenticateToken first)
  2. Check req.user.userType is in allowed roles array
  3. Allows: 'admin', 'faculty', 'student'
  4. Returns 403 Forbidden if insufficient permissions
}
```

**Usage Example:**
```javascript
router.post('/faculty', 
  authenticateToken,
  authorize('admin', 'faculty'),  // Only admin/faculty can create faculty
  createFaculty
);
```

---

## 5. ENHANCED AUTHENTICATION FEATURES

### 5.1 Account Lockout Mechanism
Prevents brute force attacks with automatic lockout:

```javascript
{
  isLocked: BOOLEAN (default: false),
  lockoutUntil: DATE,
  failedLoginAttempts: INTEGER (default: 0),
  maxFailedAttempts: INTEGER (default: 5),
  lockoutDurationMinutes: INTEGER (default: 30),
  lastFailedLogin: DATE,
  lastFailedLoginIP: STRING
}
```

**Logic:**
- Each failed login increments `failedLoginAttempts`
- After 5 failed attempts, account locked for 30 minutes
- Successful login resets counter to 0

### 5.2 Login History Tracking

```javascript
{
  loginHistory: JSONB (array of last 10 logins),
  lastLogin: DATE,
  lastLoginIP: STRING,
  lastLoginUserAgent: STRING (optional)
}

// Structure of each entry
{
  timestamp: DateTime,
  ip: "192.168.1.1",
  success: true,
  userAgent: "Mozilla/5.0..." (optional)
}
```

**Maintains**: Audit trail for security analysis

### 5.3 Audit Logging

```javascript
{
  auditLog: JSONB (array of last 50 audit entries)
}

// Structure of each entry
{
  timestamp: DateTime,
  action: "login_success" | "password_change" | "faculty_created" | etc.,
  details: { /* action-specific data */ },
  ip: "192.168.1.1"
}
```

### 5.4 Two-Factor Authentication (2FA) Support
Infrastructure for 2FA (currently not fully implemented):

```javascript
{
  twoFactorEnabled: BOOLEAN (default: false),
  twoFactorSecret: STRING (TOTP secret key)
}
```

### 5.5 Session Management

```javascript
{
  sessionToken: STRING (current active JWT),
  sessionExpires: DATE,
  refreshToken: STRING (for token renewal),
  refreshTokenExpires: DATE,
  passwordChangedAt: DATE (track password changes)
}
```

---

## 6. ROLE-BASED ACCESS CONTROL (RBAC) IMPLEMENTATION

### 6.1 Authorization Hierarchy

```
┌─────────────────────────────────────────┐
│           RBAC Authorization             │
├─────────────────────────────────────────┤
│ Admin ───────────────────────────────┐  │
│ Faculty                               │  │
│  ├─ Principal (can manage all)       ├──┤
│  ├─ HOD (can manage department)      │  │
│  └─ Faculty (can teach courses)      │  │
│ Student                               │  │
└─────────────────────────────────────────┘
```

### 6.2 Faculty Access Control Example

**Faculty List Endpoint**: `GET /faculty`

```javascript
// Role-Based Filtering Logic
if (user.userType === 'faculty') {
  if (user.facultyRole === 'hod') {
    // HOD can only see faculty in their department
    whereClause.departmentId = user.departmentId;
  } else if (user.facultyRole === 'faculty') {
    // Regular faculty sees only colleagues in same department
    whereClause.departmentId = user.departmentId;
  }
  // Principal sees all faculty (no additional restriction)
}
```

### 6.3 Faculty Creation Permissions

**Endpoint**: `POST /faculty`

```javascript
// Permission Check
if (user.userType !== 'admin' && 
    !(user.userType === 'faculty' && 
      ['principal', 'hod'].includes(user.facultyRole))) {
  return 403 Forbidden;
}

// Role-Specific Constraints
- Principal: Only 1 per institution (enforced)
- HOD: Only 1 per department (enforced)
- Faculty: Multiple allowed per department
- Can only create faculty in their scope (Principal: all, HOD: department)
```

### 6.4 Department-Scoped Access

```javascript
{
  departmentId: INTEGER,              // Primary department
  assignedDepartments: JSONB,         // Multiple departments (for Principal/HOD)
  canManageFaculty: BOOLEAN           // Permission flag
}

// Usage
if (user.facultyRole === 'hod') {
  // Check if faculty's department is in user's assignedDepartments
  if (!user.assignedDepartments.includes(faculty.departmentId)) {
    return 403 Forbidden;
  }
}
```

---

## 7. DATABASE SCHEMA

### 7.1 Users Table (Primary)

| Column | Type | Key | Notes |
|--------|------|-----|-------|
| id | INTEGER | PRIMARY | Auto-increment |
| email | STRING | UNIQUE | Email validation enforced |
| password | STRING | - | Bcrypt hashed |
| userType | ENUM | - | 'admin', 'faculty', 'student' |
| facultyRole | ENUM | - | 'principal', 'hod', 'faculty' |
| universityId | INTEGER | FK | Reference to universities |
| departmentId | INTEGER | FK | Reference to departments |
| isActive | BOOLEAN | - | Default: true |
| createdAt | TIMESTAMP | - | Auto |
| updatedAt | TIMESTAMP | - | Auto |

### 7.2 Supporting Tables

```sql
-- Universities
CREATE TABLE universities (
  id INTEGER PRIMARY KEY,
  name STRING,
  code STRING UNIQUE
);

-- Departments
CREATE TABLE departments (
  id INTEGER PRIMARY KEY,
  name STRING,
  code STRING,
  universityId INTEGER FK
);
```

### 7.3 Indexes

```javascript
indexes: [
  { unique: true, fields: ['email'] },          // Fast email lookup
  { fields: ['user_type'] },                    // Filter by user type
  { fields: ['faculty_role', 'department_id'] } // Faculty filtering
]
```

---

## 8. API ENDPOINTS

### 8.1 Authentication Endpoints

#### **Register (Public)**
```http
POST /auth/register
Content-Type: application/json

{
  "email": "student@university.edu",
  "password": "securePassword123",
  "universityCode": "UNIV_CODE",
  "firstName": "John",
  "lastName": "Doe"
}

Response 201:
{
  "message": "User registered successfully",
  "token": "eyJhbGc...",
  "user": {
    "id": 1,
    "email": "student@university.edu",
    "userType": "student",
    "firstName": "John",
    "lastName": "Doe"
  }
}
```

#### **Login (Public with Rate Limit)**
```http
POST /auth/login
Content-Type: application/json

{
  "email": "user@university.edu",
  "password": "password123"
}

Response 200:
{
  "message": "Login successful",
  "token": "eyJhbGc...",
  "user": {
    "id": 1,
    "email": "user@university.edu",
    "userType": "faculty",
    "facultyRole": "principal",
    "firstName": "John",
    "lastName": "Doe"
  }
}

// If password change required:
Response 200:
{
  "message": "Password change required",
  "code": "PASSWORD_CHANGE_REQUIRED",
  "tempToken": "eyJhbGc...",
  "mustChangePassword": true
}
```

#### **Get Profile (Authenticated)**
```http
GET /auth/profile
Authorization: Bearer {token}

Response 200:
{
  "success": true,
  "user": { /* full user data */ }
}
```

#### **Update Profile (Authenticated)**
```http
PUT /auth/profile
Authorization: Bearer {token}
Content-Type: application/json

{
  "firstName": "Jane",
  "lastName": "Smith",
  "personalNumber": "+1234567890"
}
```

#### **Change Password (Authenticated)**
```http
PUT /auth/change-password
Authorization: Bearer {token}
Content-Type: application/json

{
  "currentPassword": "oldPassword123",
  "newPassword": "newPassword456"
}
```

### 8.2 Faculty Management Endpoints

#### **Create Faculty (Admin/Principal/HOD)**
```http
POST /faculty
Authorization: Bearer {token}
Content-Type: application/json

{
  "email": "faculty@university.edu",
  "firstName": "Prof",
  "lastName": "Smith",
  "facultyRole": "hod",
  "departmentId": 1,
  "universityId": 1,
  "phone": "+1234567890",
  "password": "customPassword123"  // Optional
}

Response 201:
{
  "message": "Faculty account created successfully",
  "faculty": {
    "id": 2,
    "email": "faculty@university.edu",
    "facultyRole": "hod",
    "employeeId": "CSE-25-001",
    "canManageFaculty": true
  }
}
```

#### **Get Faculty List (Authenticated Faculty/Admin)**
```http
GET /faculty?page=1&limit=10&role=hod&departmentId=1&search=Smith
Authorization: Bearer {token}

Response 200:
{
  "faculty": [ { /* faculty objects */ } ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 5,
    "totalCount": 50,
    "hasNextPage": true
  }
}
```

#### **Update Faculty (Authorized Personnel)**
```http
PUT /faculty/{facultyId}
Authorization: Bearer {token}
Content-Type: application/json

{
  "firstName": "Updated",
  "facultyRole": "faculty"
}
```

#### **Reset Faculty Password (Admin/Principal/HOD)**
```http
POST /faculty/{facultyId}/reset-password
Authorization: Bearer {token}

Response 200:
{
  "message": "Password reset successfully",
  "tempPassword": "faculty"
}
```

---

## 9. ERROR HANDLING & CODES

### 9.1 Authentication Errors

| Code | HTTP | Message | Cause |
|------|------|---------|-------|
| NO_TOKEN | 401 | Access token required | No Authorization header |
| INVALID_TOKEN | 401 | Invalid token | Malformed/unsigned token |
| TOKEN_EXPIRED | 401 | Token expired | Token past expiration time |
| INVALID_USER | 401 | User not found or inactive | User doesn't exist or isActive=false |
| INVALID_CREDENTIALS | 401 | Invalid email or password | Wrong credentials |
| ACCOUNT_DEACTIVATED | 401 | Account is deactivated | User isActive=false |

### 9.2 Authorization Errors

| Code | HTTP | Message | Cause |
|------|------|---------|-------|
| FORBIDDEN | 403 | Insufficient permissions | User lacks required role |
| NO_AUTH | 401 | Authentication required | No authenticated user |

### 9.3 Resource Errors

| Code | HTTP | Message | Cause |
|------|------|---------|-------|
| USER_EXISTS | 400 | User already exists | Email duplicate on registration |
| EMAIL_EXISTS | 400 | Email already in use | Email duplicate on update |
| WEAK_PASSWORD | 400 | Password too weak | Password < 6 characters |
| PRINCIPAL_EXISTS | 400 | Principal already exists | Only 1 principal allowed |
| HOD_EXISTS | 400 | HOD already exists for department | Only 1 HOD per department |
| FACULTY_NOT_FOUND | 404 | Faculty member not found | Invalid facultyId |

---

## 10. ENVIRONMENT VARIABLES

```bash
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ubispider
DB_USER=postgres
DB_PASSWORD=yourpassword

# JWT Configuration
JWT_SECRET=your_secret_key_min_32_chars_recommended
JWT_EXPIRES_IN=24h

# Frontend URLs
FRONTEND_URL=https://yourdomain.com
FRONTEND_LOCAL_1=http://localhost:5173
FRONTEND_LOCAL_2=http://localhost:5174

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000        # 15 minutes
RATE_LIMIT_MAX_REQUESTS=100

# Environment
NODE_ENV=development|production
```

---

## 11. SECURITY BEST PRACTICES IMPLEMENTED

✅ **Password Security**
- Bcrypt hashing with 12 salt rounds
- Minimum 6 character requirement
- Automatic hashing on create/update

✅ **Token Security**
- JWT with expiration
- Signed with secret key
- Verified on every protected request

✅ **Rate Limiting**
- General: 100 requests per 15 min
- Auth: 5 attempts per 15 min
- Prevents brute force attacks

✅ **CORS Protection**
- Whitelist trusted origins
- Credentials required
- Specific methods allowed

✅ **HTTP Headers**
- Helmet middleware enabled
- Prevents common attacks (XSS, clickjacking, etc.)

✅ **Account Protection**
- Account lockout after 5 failed attempts
- 30-minute lockout duration
- Login history tracking
- Audit logging

✅ **Role-Based Access**
- Granular permissions per user type
- Department-scoped access
- Hierarchical faculty roles

✅ **Input Validation**
- Email format validation
- Password strength validation
- Express-validator integration

---

## 12. CASE STUDY APPLICATION: Role-Based Access Control Portal

### Use Case Example: Faculty Management Portal

**Scenario**: A Principal needs to manage faculty across departments.

**Access Flow**:
1. **Login**: Principal logs in with email/password
   - Password hashed and compared with bcrypt
   - JWT token generated (24-hour expiry)
   - Account lockout protection engaged

2. **Permission Check**: Access Faculty Management
   - Middleware verifies JWT signature
   - Checks user.userType === 'faculty'
   - Checks user.facultyRole === 'principal'
   - Authorization middleware passes control to handler

3. **View Faculty List**:
   - Database query filters: userType='faculty' (no department restriction for Principal)
   - Results include: [HOD1, HOD2, Faculty1, Faculty2, ...]
   - Pagination applied (10 per page)

4. **Create HOD**:
   - POST /faculty with facultyRole='hod' and departmentId
   - Controller checks Principal permission ✓
   - Verifies no existing HOD for department ✓
   - Auto-generates employeeId: "CSE-25-001"
   - Creates user with default password "faculty"
   - Admin must change password on first login

5. **Update Faculty Role**:
   - Principal updates Faculty → HOD
   - Permission check: Only Principal/Admin can change roles ✓
   - Department HOD uniqueness validation ✓
   - canManageFaculty flag updated
   - Audit logged: "faculty_role_changed"

6. **Reset Password**:
   - Principal resets HOD's password
   - Permission check: Department match verified ✓
   - Password reset to default "faculty"
   - Audit entry: "password_reset" with timestamp/IP

**Security Guarantees**:
- ✓ Only Principal can perform these actions (role-based)
- ✓ Department-specific HODs can manage faculty in their department
- ✓ Rate limiting prevents automated attacks
- ✓ Audit trail documents all changes
- ✓ Account lockout after 5 failed logins
- ✓ Login history tracked with IP addresses

---

## 13. IMPLEMENTATION SUMMARY

| Aspect | Technology | Implementation |
|--------|-----------|-----------------|
| **Authentication** | JWT | Stateless token-based auth |
| **Password Hashing** | Bcryptjs (12 rounds) | Automatic via Sequelize hooks |
| **Authorization** | Custom Middleware | Role & Scope-based checks |
| **Database** | PostgreSQL + Sequelize | Normalized schema with relationships |
| **Rate Limiting** | express-rate-limit | Per-endpoint configurations |
| **Security Headers** | Helmet | CORS, XSS, Clickjacking protection |
| **Input Validation** | express-validator | Pre-middleware validation |
| **Account Protection** | Custom Counters | Lockout after 5 failed attempts |
| **Audit Trail** | JSONB Fields | Login history & audit logs |
| **Role Hierarchy** | Database Enums | 3 user types + 3 faculty sub-roles |

---

## 14. DEPENDENCIES & VERSIONS

```json
{
  "core": {
    "express": "^5.1.0",
    "sequelize": "^6.37.7",
    "pg": "^8.12.0"
  },
  "security": {
    "jsonwebtoken": "^9.0.2",
    "bcryptjs": "^3.0.2",
    "helmet": "^8.1.0",
    "express-rate-limit": "^8.1.0"
  },
  "utilities": {
    "cors": "^2.8.5",
    "express-validator": "^7.2.1",
    "dotenv": "^16.4.5"
  }
}
```

---

## 15. CONCLUSION

The Ubispider authentication system provides a **production-ready, multi-tier RBAC implementation** with:

- ✅ JWT-based stateless authentication
- ✅ Bcrypt password hashing (12 rounds)
- ✅ Granular role-based access control
- ✅ Department-scoped permissions
- ✅ Advanced security features (rate limiting, account lockout, audit logging)
- ✅ Support for future enhancements (2FA, refresh tokens)

This makes it ideal for a **case study on role-based access control portals** in educational institutions.

---

**Document Version**: 1.0  
**Last Updated**: 2025-11-12  
**Framework**: Ubispider University Management System
