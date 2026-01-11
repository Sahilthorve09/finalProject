const express = require('express');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

// Import middleware
const { cors, helmet, generalLimiter } = require('./middleware/security');

// Import database and models
const { testConnection } = require('./config/database');
const { initializeDatabase, ExamTimetable, User, BankQuestion, CodingProblem, CodingTestCase, CodingSubmission, WeeklyTest, PlacementResult, Job, JobApplication, AttendanceSession } = require('./models');

// Import services
const SchedulerService = require('./services/schedulerService');

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const admissionRoutes = require('./routes/admission');
const paymentRoutes = require('./routes/paymentRoutes');
const adminPaymentRoutes = require('./routes/adminPaymentRoutes');
const scheduleRoutes = require('./routes/scheduleRoutes');
const universityRoutes = require('./routes/university');
const courseRoutes = require('./routes/courses');
const enrollmentRoutes = require('./routes/enrollments');
const attendanceRoutes = require('./routes/attendance');
const gradeRoutes = require('./routes/grades');
const notificationRoutes = require('./routes/notifications');
const bonafideRoutes = require('./routes/bonafide');
const dashboardRoutes = require('./routes/dashboard');
const jobRoutes = require('./routes/jobs');
const applicationRoutes = require('./routes/applications');
const examRoutes = require('./routes/exams');
const examSessionRoutes = require('./routes/examSessions');
const examGradingRoutes = require('./routes/examGrading');
const examTimetableRoutes = require('./routes/examTimetables');
const publicRoutes = require('./routes/public');
const placementTestsRoutes = require('./routes/placementTests');
const facultyRoutes = require('./routes/facultyRoutes');
const facultyAuthRoutes = require('./routes/facultyAuth');
const studyMaterialsRoutes = require('./routes/studyMaterials');
const assignmentsNotesRoutes = require('./routes/assignmentsNotes');
const fileRoutes = require('./routes/files');
const backlogRoutes = require('./routes/backlogs');

// Create Express app
const app = express();

// Create scheduler service instance
const schedulerService = new SchedulerService();

// Trust proxy (important for rate limiting and IP detection)
app.set('trust proxy', 1);

// Apply security middleware
app.use(helmet);
app.use(cors);
app.use(generalLimiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging middleware (development only)
if (process.env.NODE_ENV === 'development') {
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
  });
}

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: '🚀 UniSpider Backend API is running!',
    version: '1.0.0',
    endpoints: {
      api: '/api',
      health: '/health',
      docs: '/api'
    }
  });
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    version: '1.0.0'
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admission', admissionRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/admin/payment', adminPaymentRoutes);
app.use('/api/schedule', scheduleRoutes);
app.use('/api', universityRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/enrollments', enrollmentRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/grades', gradeRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/bonafide', bonafideRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/exams', examRoutes);
app.use('/api/exam-sessions', examSessionRoutes);
app.use('/api/exam-grading', examGradingRoutes);
app.use('/api/exam-timetables', examTimetableRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/placement-tests', placementTestsRoutes);
app.use('/api/faculty', facultyRoutes);
app.use('/api/faculty-auth', facultyAuthRoutes);
app.use('/api/study-materials', studyMaterialsRoutes); // legacy
app.use('/api/assignments-notes', assignmentsNotesRoutes); // new unified feature
app.use('/api/files', fileRoutes);
app.use('/api/backlogs', backlogRoutes);

// API info endpoint
app.get('/api', (req, res) => {
  res.json({
    message: 'UniSpider Backend API - Comprehensive University Management System',
    version: '2.0.0',
    description: 'Complete backend system connecting faculty, students, and admin with role-based access control',
    features: [
      'Multi-university and department support',
      'Course and enrollment management',
      'Attendance tracking system',
      'Grade and assessment management',
      'Real-time notifications',
      'Role-specific dashboards',
      'Comprehensive analytics'
    ],
    endpoints: {
      auth: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        profile: 'GET /api/auth/profile',
        updateProfile: 'PUT /api/auth/profile',
        changePassword: 'PUT /api/auth/change-password',
        forcePasswordChange: 'POST /api/auth/force-password-change (Faculty first login)',
        logout: 'POST /api/auth/logout'
      },
      users: {
        getAllUsers: 'GET /api/users',
        getUserById: 'GET /api/users/:id',
        updateUser: 'PUT /api/users/:id',
        deleteUser: 'DELETE /api/users/:id',
        deactivateUser: 'PATCH /api/users/:id/deactivate',
        activateUser: 'PATCH /api/users/:id/activate',
        getStats: 'GET /api/users/stats'
      },
      universities: {
        getAllUniversities: 'GET /api/universities',
        getUniversityById: 'GET /api/universities/:id',
        createUniversity: 'POST /api/universities',
        updateUniversity: 'PUT /api/universities/:id',
        deleteUniversity: 'DELETE /api/universities/:id'
      },
      departments: {
        getAllDepartments: 'GET /api/departments',
        getDepartmentById: 'GET /api/departments/:id',
        createDepartment: 'POST /api/departments',
        updateDepartment: 'PUT /api/departments/:id',
        deleteDepartment: 'DELETE /api/departments/:id'
      },
      courses: {
        getAllCourses: 'GET /api/courses',
        getCourseById: 'GET /api/courses/:id',
        createCourse: 'POST /api/courses (Admin only)',
        updateCourse: 'PUT /api/courses/:id (Admin/Faculty)',
        deleteCourse: 'DELETE /api/courses/:id (Admin only)'
      },
      enrollments: {
        getAllEnrollments: 'GET /api/enrollments',
        getEnrollmentById: 'GET /api/enrollments/:id',
        createEnrollment: 'POST /api/enrollments (Student/Admin)',
        updateEnrollment: 'PUT /api/enrollments/:id (Admin/Faculty)',
        deleteEnrollment: 'DELETE /api/enrollments/:id (Admin only)',
        bulkEnrollment: 'POST /api/enrollments/bulk (Admin only)'
      },
      attendance: {
        getAllAttendance: 'GET /api/attendance',
        getAttendanceSummary: 'GET /api/attendance/summary/:courseId (Admin/Faculty)',
        markAttendance: 'POST /api/attendance/mark (Faculty only)',
        getStudentAttendance: 'GET /api/attendance/student/:studentId',
        updateAttendance: 'PUT /api/attendance/:id (Faculty/Admin)',
        deleteAttendance: 'DELETE /api/attendance/:id (Faculty/Admin)'
      },
      grades: {
        getAllGrades: 'GET /api/grades',
        getGradeById: 'GET /api/grades/:id',
        createGrade: 'POST /api/grades (Faculty only)',
        updateGrade: 'PUT /api/grades/:id (Faculty only)',
        publishGrade: 'PUT /api/grades/:id/publish (Faculty only)',
        bulkPublishGrades: 'PUT /api/grades/course/:courseId/publish (Faculty only)',
        getStudentGradeSummary: 'GET /api/grades/student/:studentId/summary',
        getCourseGradeStats: 'GET /api/grades/course/:courseId/stats (Faculty/Admin)',
        deleteGrade: 'DELETE /api/grades/:id (Faculty only)'
      },
      notifications: {
        getAllNotifications: 'GET /api/notifications',
        getUnreadCount: 'GET /api/notifications/unread-count',
        getNotificationById: 'GET /api/notifications/:id',
        createNotification: 'POST /api/notifications (Admin/Faculty)',
        markAsRead: 'PUT /api/notifications/:id/read',
        markAllAsRead: 'PUT /api/notifications/mark-all-read',
        getSentNotifications: 'GET /api/notifications/sent (Admin/Faculty)',
        deleteNotification: 'DELETE /api/notifications/:id'
      },
      dashboard: {
        getDashboard: 'GET /api/dashboard (Role-specific data)',
        getAnalytics: 'GET /api/dashboard/analytics (Admin only)'
      },
      admission: {
        getOptions: 'GET /api/admission/options',
        admitStudent: 'POST /api/admission/admit',
        getAllStudents: 'GET /api/admission/students',
        getStats: 'GET /api/admission/stats',
        updateStudent: 'PUT /api/admission/students/:id'
      },
      payment: {
        getHistory: 'GET /api/payment/history',
        processPayment: 'POST /api/payment/process',
        generateReceipt: 'POST /api/payment/receipt'
      },
      schedule: {
        getTodaySchedule: 'GET /api/schedule/today',
        getWeekSchedule: 'GET /api/schedule/week'
      },
      exams: {
        createExam: 'POST /api/exams (Admin/Faculty)',
        getAllExams: 'GET /api/exams',
        getExamById: 'GET /api/exams/:id',
        updateExam: 'PUT /api/exams/:id (Admin/Faculty)',
        deleteExam: 'DELETE /api/exams/:id (Admin only)',
        publishExam: 'PATCH /api/exams/:id/publish (Admin/Faculty)',
        getExamStats: 'GET /api/exams/:id/stats (Admin/Faculty)'
      },
      examSessions: {
        startExam: 'POST /api/exam-sessions/:examId/start (Students)',
        saveAnswer: 'PATCH /api/exam-sessions/:sessionId/answer (Students)',
        submitExam: 'POST /api/exam-sessions/:sessionId/submit (Students)',
        getSessionStatus: 'GET /api/exam-sessions/:sessionId/status (Students)',
        logActivity: 'POST /api/exam-sessions/:sessionId/log-activity (Students)',
        getResults: 'GET /api/exam-sessions/results/:examId (Students)'
      },
      examGrading: {
        getSubmissions: 'GET /api/exam-grading/:examId/submissions (Admin/Faculty)',
        getSessionDetails: 'GET /api/exam-grading/session/:sessionId/details (Admin/Faculty)',
        gradeExam: 'POST /api/exam-grading/session/:sessionId/grade (Admin/Faculty)',
        publishResults: 'PATCH /api/exam-grading/exam/:examId/publish-results (Admin/Faculty)',
        getAnalytics: 'GET /api/exam-grading/:examId/analytics (Admin/Faculty)',
        requestReview: 'POST /api/exam-grading/result/:resultId/request-review (Students)'
      },
      faculty: {
        createFaculty: 'POST /api/faculty (Admin/Principal/HOD only)',
        getFacultyList: 'GET /api/faculty (Admin/Faculty only)',
        getFacultyStats: 'GET /api/faculty/stats (Admin/Faculty only)',
        updateFaculty: 'PUT /api/faculty/:facultyId (Admin/Principal/HOD only)',
        resetPassword: 'POST /api/faculty/:facultyId/reset-password (Admin/Principal/HOD only)'
      }
    },
    userRoles: {
      admin: {
        permissions: [
          'Full system access',
          'University and department management',
          'User management',
          'Course creation and assignment',
          'System analytics and reporting',
          'Bulk operations',
          'Create and manage all exams',
          'Grade and review all submissions',
          'Publish exam results system-wide'
        ]
      },
      faculty: {
        roles: {
          principal: 'System-wide faculty management and oversight',
          hod: 'Department-level faculty and student management', 
          faculty: 'Course-level teaching and assessment duties'
        },
        permissions: {
          all: [
            'View assigned courses and enrolled students',
            'Mark attendance for their courses',
            'Create and manage grades/assessments',
            'Send notifications to students in their department',
            'View course and student analytics',
            'Update course information (limited)',
            'Create and manage exams for their subjects',
            'Grade student submissions',
            'Publish exam results for their exams',
            'View exam analytics and statistics'
          ],
          principal: [
            'Manage all faculty members system-wide',
            'Create HOD and faculty accounts',
            'Access all departments and courses',
            'System-wide analytics and reporting',
            'Manage inter-departmental activities'
          ],
          hod: [
            'Manage faculty within assigned department',
            'Create faculty accounts for their department',
            'Department-specific analytics and reporting',
            'Oversee departmental courses and students'
          ]
        }
      },
      student: {
        permissions: [
          'View their own courses and enrollments',
          'View their attendance records',
          'View published grades',
          'Receive and manage notifications',
          'Self-enrollment in available courses',
          'View academic performance dashboard',
          'Take published exams for their department/year',
          'View their exam results and feedback',
          'Request review for exam results'
        ]
      }
    }
  });
});

// Note: Express automatically handles nested routes when mounting with /api

// Global error handling middleware
app.use((error, req, res, next) => {
  console.error('Global error handler:', error);

  // Sequelize validation errors
  if (error.name === 'SequelizeValidationError') {
    return res.status(400).json({
      error: 'Validation failed',
      code: 'VALIDATION_ERROR',
      details: error.errors.map(err => ({
        field: err.path,
        message: err.message,
        value: err.value
      }))
    });
  }

  // Sequelize unique constraint errors
  if (error.name === 'SequelizeUniqueConstraintError') {
    return res.status(400).json({
      error: 'Resource already exists',
      code: 'UNIQUE_CONSTRAINT_ERROR',
      details: error.errors.map(err => ({
        field: err.path,
        message: err.message,
        value: err.value
      }))
    });
  }

  // Default error response
  res.status(error.status || 500).json({
    error: error.message || 'Internal Server Error',
    code: error.code || 'INTERNAL_ERROR',
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
  });
});

// Handle 404 for all routes (including undefined API endpoints)
app.use((req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({
      error: 'API endpoint not found',
      code: 'ENDPOINT_NOT_FOUND',
      path: req.path,
      method: req.method
    });
  }
  
  res.status(404).json({
    error: 'Route not found',
    code: 'ROUTE_NOT_FOUND',
    path: req.path,
    method: req.method
  });
});

// Initialize database and start server
const startServer = async () => {
  try {
    // Test database connection
    await testConnection();
    
    // Initialize database (sync models and create default users)
    await initializeDatabase();

    // Ensure ExamTimetable table exists and is up to date
    try {
      await ExamTimetable.sync({ alter: true });
      await BankQuestion.sync({ alter: true });
      await CodingProblem.sync({ alter: true });
      await CodingTestCase.sync({ alter: true });
      await CodingSubmission.sync({ alter: true });
      await WeeklyTest.sync({ alter: true });
      await PlacementResult.sync({ alter: true });
      await Job.sync({ alter: true });
      await JobApplication.sync({ alter: true });
      console.log('✅ Ensured exam-related, placement, and jobs tables exist (altered)');
    } catch (e) {
      console.error('❌ Failed to sync tables:', e.message);
    }

    // Ensure AttendanceSession table exists
    try {
      await AttendanceSession.sync({ alter: true });
      console.log('✅ Ensured AttendanceSession table exists (altered)');
    } catch (e) {
      console.error('❌ Failed to sync AttendanceSession table:', e.message);
    }

    // Ensure User table includes latest columns (facultyRole, employeeId)
    try {
      await User.sync({ alter: true });
      console.log('✅ Ensured User table is up to date');
    } catch (e) {
      console.error('❌ Failed to sync User table:', e.message);
    }

    // Initialize scheduler service for automated tasks
    await schedulerService.initialize();

    // Start the server
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
      console.log('🚀 Server is running!');
      console.log(`📍 Port: ${PORT}`);
      console.log(`🌍 Environment: ${process.env.NODE_ENV}`);
      console.log(`🔗 API Base URL: http://localhost:${PORT}/api`);
      console.log(`📖 API Documentation: http://localhost:${PORT}/api`);
      console.log(`❤️  Health Check: http://localhost:${PORT}/health`);
      console.log('');
      console.log('Demo Credentials:');
      console.log('👑 Admin: admin@unispider.com / 123456');
      console.log('👨‍🏫 Faculty: faculty@unispider.com / 123456');
      console.log('👨‍🎓 Student: student@unispider.com / 123456');
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  await schedulerService.shutdown();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received. Shutting down gracefully...');
  await schedulerService.shutdown();
  process.exit(0);
});

// Start the server in traditional runtime only
if (!process.env.VERCEL) {
  startServer();
}

module.exports = app;
