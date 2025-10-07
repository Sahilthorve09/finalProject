# UniSpider Backend API

A comprehensive backend API for the UniSpider university management system built with Express.js, PostgreSQL, and JWT authentication.

## 🚀 Features

- **Authentication & Authorization**: JWT-based authentication with role-based access control (Admin, Faculty, Student)
- **User Management**: Complete CRUD operations for user management
- **Security**: CORS, Helmet, rate limiting, input validation, and password hashing
- **Database**: PostgreSQL with Sequelize ORM for robust data management (JSONB for unstructured data, GIN indexes, partitioning ready)
- **API Documentation**: Self-documenting endpoints with comprehensive error handling

## 📋 Prerequisites

- Node.js (v16 or higher)
- PostgreSQL (v13 or higher)
- npm or yarn package manager

## 🛠️ Installation

1. **Clone and navigate to backend directory**:
   ```bash
   cd backend
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up PostgreSQL database**:
- Create a new PostgreSQL database named `unispider_db`
   - Update database credentials in `.env` file

4. **Configure environment variables**:
   - Copy `.env` file and update the following variables:
```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=unispider_db
DB_USER=your_postgres_username
DB_PASSWORD=your_postgres_password
 
# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_here_make_it_long_and_complex
JWT_REFRESH_SECRET=your_refresh_token_secret_here
```

5. **Start the server**:
   ```bash
   # Development mode (with auto-restart)
   npm run dev
   
   # Production mode
   npm start
   ```

## 🌐 API Endpoints

### Base URL
```
http://localhost:5000/api
```

### Authentication Endpoints

#### Register User
- **POST** `/api/auth/register`
- **Body**:
  ```json
  {
    "email": "user@example.com",
    "password": "password123",
    "universityCode": "STU001",
    "firstName": "John",
    "lastName": "Doe"
  }
  ```

#### Login
- **POST** `/api/auth/login`
- **Body**:
  ```json
  {
    "email": "user@example.com",
    "password": "password123"
  }
  ```

#### Get Profile
- **GET** `/api/auth/profile`
- **Headers**: `Authorization: Bearer <token>`

#### Update Profile
- **PUT** `/api/auth/profile`
- **Headers**: `Authorization: Bearer <token>`
- **Body**:
  ```json
  {
    "firstName": "Updated Name",
    "lastName": "Updated Last Name",
    "email": "updated@example.com"
  }
  ```

#### Change Password
- **PUT** `/api/auth/change-password`
- **Headers**: `Authorization: Bearer <token>`
- **Body**:
  ```json
  {
    "currentPassword": "oldpassword",
    "newPassword": "newpassword123",
    "confirmPassword": "newpassword123"
  }
  ```

#### Logout
- **POST** `/api/auth/logout`
- **Headers**: `Authorization: Bearer <token>`

### User Management Endpoints (Admin/Faculty)

#### Get All Users (Admin Only)
- **GET** `/api/users`
- **Headers**: `Authorization: Bearer <token>`
- **Query Parameters**:
  - `page` (optional): Page number (default: 1)
  - `limit` (optional): Items per page (default: 10)
  - `search` (optional): Search by email, first name, or last name
  - `userType` (optional): Filter by user type (admin, faculty, student)

#### Get User by ID
- **GET** `/api/users/:id`
- **Headers**: `Authorization: Bearer <token>`

#### Update User (Admin Only)
- **PUT** `/api/users/:id`
- **Headers**: `Authorization: Bearer <token>`
- **Body**:
  ```json
  {
    "email": "user@example.com",
    "firstName": "Updated Name",
    "lastName": "Updated Last Name",
    "userType": "faculty",
    "isActive": true
  }
  ```

#### Delete User (Admin Only)
- **DELETE** `/api/users/:id`
- **Headers**: `Authorization: Bearer <token>`

#### Deactivate User (Admin Only)
- **PATCH** `/api/users/:id/deactivate`
- **Headers**: `Authorization: Bearer <token>`

#### Activate User (Admin Only)
- **PATCH** `/api/users/:id/activate`
- **Headers**: `Authorization: Bearer <token>`

#### Get Dashboard Stats (Admin/Faculty)
- **GET** `/api/users/stats`
- **Headers**: `Authorization: Bearer <token>`

## 🔐 Authentication & Authorization

### User Roles
- **Admin**: Full access to all endpoints and user management
- **Faculty**: Can view user statistics and limited user information
- **Student**: Can only view and update their own profile

### JWT Token
- Include the JWT token in the Authorization header: `Bearer <token>`
- Tokens expire in 24 hours (configurable)
- Invalid or expired tokens return 401 Unauthorized

### University Codes
The system supports the following university codes for user registration:
- **Admin Codes**: `ADM001`, `ADMIN`
- **Faculty Codes**: `FAC001`, `FAC002`
- **Student Codes**: `STU001`, `STU002`, `DEMO`

## 🧪 Demo Credentials

The system automatically creates demo users for testing:

```
👑 Admin: admin@123 / 12345
👨‍🏫 Faculty: faculty@123 / 12345
👨‍🎓 Student: student@123 / 12345
```

## 📊 Database Schema

### Users Table
```sql
CREATE TABLE Users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  userType ENUM('admin', 'faculty', 'student') NOT NULL DEFAULT 'student',
  universityCode VARCHAR(255),
  firstName VARCHAR(255),
  lastName VARCHAR(255),
  isActive BOOLEAN DEFAULT true,
  lastLogin DATETIME,
  resetPasswordToken VARCHAR(255),
  resetPasswordExpires DATETIME,
  createdAt DATETIME NOT NULL,
  updatedAt DATETIME NOT NULL
);
```

## 🚦 Error Handling

The API returns consistent error responses:

```json
{
  "error": "Error message",
  "code": "ERROR_CODE",
  "details": ["Additional error details if applicable"]
}
```

### Common Error Codes
- `VALIDATION_ERROR`: Input validation failed
- `INVALID_CREDENTIALS`: Login failed
- `TOKEN_EXPIRED`: JWT token has expired
- `ACCESS_DENIED`: Insufficient permissions
- `USER_NOT_FOUND`: Requested user does not exist
- `EMAIL_EXISTS`: Email already in use

## 🔧 Development

### File Structure
```
backend/
├── config/
│   └── database.js          # Database configuration
├── controllers/
│   ├── authController.js    # Authentication logic
│   └── userController.js    # User management logic
├── middleware/
│   ├── security.js          # Security middleware (CORS, helmet, auth)
│   └── validation.js        # Input validation middleware
├── models/
│   ├── User.js              # User model definition
│   └── index.js             # Models initialization
├── routes/
│   ├── auth.js              # Authentication routes
│   └── users.js             # User management routes
├── .env                     # Environment configuration
├── package.json
├── README.md
└── server.js                # Main application file
```

### Running in Development Mode
```bash
npm run dev
```
This uses nodemon for automatic server restart on file changes.

## 🛡️ Security Features

- **CORS**: Cross-origin resource sharing protection
- **Helmet**: Security headers
- **Rate Limiting**: Prevents brute force attacks
- **Input Validation**: Comprehensive request validation
- **Password Hashing**: bcrypt with salt rounds
- **JWT Authentication**: Secure token-based authentication

## 📈 Health Monitoring

Check server status:
```
GET /health
```

Response:
```json
{
  "status": "OK",
  "timestamp": "2025-01-11T10:24:00.000Z",
  "environment": "development",
  "version": "1.0.0"
}
```

## 🤝 Frontend Integration

This backend is designed to work seamlessly with the UniSpider React frontend. Make sure to:

1. Update the frontend's API base URL to `http://localhost:5000/api`
2. Include JWT tokens in request headers for authenticated endpoints
3. Handle error responses appropriately in the frontend

## 📝 API Testing

You can test the API using tools like:
- **Postman**: Import the endpoints and test with the demo credentials
- **curl**: Command line testing
- **Frontend Application**: The React frontend provides a complete interface

### Example curl request:
```bash
# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@123","password":"12345"}'

# Get profile (replace <token> with actual JWT)
curl -X GET http://localhost:5000/api/auth/profile \
  -H "Authorization: Bearer <token>"
```

## 🔄 Future Enhancements

- [ ] Email verification for new accounts
- [ ] Password reset functionality via email
- [ ] User profile image upload
- [ ] Advanced logging and monitoring
- [ ] API versioning
- [ ] Database migrations
- [ ] Unit and integration tests
- [ ] Docker containerization

## 📞 Support

For issues and questions:
1. Check the error response codes and messages
2. Verify database connection and credentials
3. Ensure all environment variables are properly set
4. Check server logs for detailed error information
