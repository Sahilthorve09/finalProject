const { sequelize } = require('../config/database');
const User = require('./User');
const Subject = require('./Subject');
const Schedule = require('./Schedule');
const University = require('./University');
const Department = require('./Department');
const Course = require('./Course');
const Enrollment = require('./Enrollment');
const Attendance = require('./Attendance');
const Grade = require('./Grade');
const Notification = require('./Notification');
const Payment = require('./Payment');
const Job = require('./Job');
const JobApplication = require('./JobApplication');
const BonafideCertificate = require('./BonafideCertificate')(sequelize);
const Exam = require('./Exam');
const Question = require('./Question');
const ExamSession = require('./ExamSession');
const ExamResult = require('./ExamResult');
const ExamTimetable = require('./ExamTimetable');
const BankQuestion = require('./BankQuestion');
const CodingProblem = require('./CodingProblem');
const CodingTestCase = require('./CodingTestCase');
const CodingSubmission = require('./CodingSubmission');
const WeeklyTest = require('./WeeklyTest');
const AttendanceSession = require('./AttendanceSession');
const PlacementResult = require('./PlacementResult');
const Document = require('./Document');

// Define model associations

// University -> Department (One-to-Many)
University.hasMany(Department, {
  foreignKey: 'universityId',
  as: 'departments'
});

Department.belongsTo(University, {
  foreignKey: 'universityId',
  as: 'university'
});

// University -> User (One-to-Many)
University.hasMany(User, {
  foreignKey: 'universityId',
  as: 'users'
});

User.belongsTo(University, {
  foreignKey: 'universityId',
  as: 'university'
});

// Department -> User (One-to-Many)
Department.hasMany(User, {
  foreignKey: 'departmentId',
  as: 'users'
});

User.belongsTo(Department, {
  foreignKey: 'departmentId',
  as: 'departmentInfo'
});

// FacultyAuth relationships removed - now using User model directly

// University -> Subject (One-to-Many)
University.hasMany(Subject, {
  foreignKey: 'universityId',
  as: 'subjects'
});

Subject.belongsTo(University, {
  foreignKey: 'universityId',
  as: 'university'
});

// Department -> Subject (One-to-Many)
Department.hasMany(Subject, {
  foreignKey: 'departmentId',
  as: 'subjects'
});

Subject.belongsTo(Department, {
  foreignKey: 'departmentId',
  as: 'departmentInfo'
});

// Subject -> Schedule (One-to-Many)
Subject.hasMany(Schedule, {
  foreignKey: 'subjectId',
  as: 'schedules'
});

Schedule.belongsTo(Subject, {
  foreignKey: 'subjectId',
  as: 'subject'
});

// Course relationships
// Subject -> Course (One-to-Many)
Subject.hasMany(Course, {
  foreignKey: 'subjectId',
  as: 'courses'
});

Course.belongsTo(Subject, {
  foreignKey: 'subjectId',
  as: 'subject'
});

// Faculty -> Course (One-to-Many)
User.hasMany(Course, {
  foreignKey: 'facultyId',
  as: 'teachingCourses',
  scope: {
    userType: 'faculty'
  }
});

Course.belongsTo(User, {
  foreignKey: 'facultyId',
  as: 'faculty'
});

// University -> Course (One-to-Many)
University.hasMany(Course, {
  foreignKey: 'universityId',
  as: 'courses'
});

Course.belongsTo(University, {
  foreignKey: 'universityId',
  as: 'university'
});

// Department -> Course (One-to-Many)
Department.hasMany(Course, {
  foreignKey: 'departmentId',
  as: 'courses'
});

Course.belongsTo(Department, {
  foreignKey: 'departmentId',
  as: 'departmentInfo'
});

// Enrollment relationships
// Student -> Enrollment (One-to-Many)
User.hasMany(Enrollment, {
  foreignKey: 'studentId',
  as: 'enrollments',
  scope: {
    userType: 'student'
  }
});

Enrollment.belongsTo(User, {
  foreignKey: 'studentId',
  as: 'student'
});

// Course -> Enrollment (One-to-Many)
Course.hasMany(Enrollment, {
  foreignKey: 'courseId',
  as: 'enrollments'
});

Enrollment.belongsTo(Course, {
  foreignKey: 'courseId',
  as: 'course'
});

// Attendance relationships
// Enrollment -> Attendance (One-to-Many)
Enrollment.hasMany(Attendance, {
  foreignKey: 'enrollmentId',
  as: 'attendanceRecords'
});

Attendance.belongsTo(Enrollment, {
  foreignKey: 'enrollmentId',
  as: 'enrollment'
});

// Course -> Attendance (One-to-Many)
Course.hasMany(Attendance, {
  foreignKey: 'courseId',
  as: 'attendanceRecords'
});

Attendance.belongsTo(Course, {
  foreignKey: 'courseId',
  as: 'course'
});

// Student -> Attendance (One-to-Many)
User.hasMany(Attendance, {
  foreignKey: 'studentId',
  as: 'attendanceRecords',
  scope: {
    userType: 'student'
  }
});

Attendance.belongsTo(User, {
  foreignKey: 'studentId',
  as: 'student'
});

// Faculty -> Attendance (One-to-Many) - who marked
User.hasMany(Attendance, {
  foreignKey: 'markedBy',
  as: 'markedAttendance',
  scope: {
    userType: 'faculty'
  }
});

Attendance.belongsTo(User, {
  foreignKey: 'markedBy',
  as: 'markedByFaculty'
});

// Grade relationships
// Enrollment -> Grade (One-to-Many)
Enrollment.hasMany(Grade, {
  foreignKey: 'enrollmentId',
  as: 'grades'
});

Grade.belongsTo(Enrollment, {
  foreignKey: 'enrollmentId',
  as: 'enrollment'
});

// Course -> Grade (One-to-Many)
Course.hasMany(Grade, {
  foreignKey: 'courseId',
  as: 'grades'
});

Grade.belongsTo(Course, {
  foreignKey: 'courseId',
  as: 'course'
});

// Student -> Grade (One-to-Many)
User.hasMany(Grade, {
  foreignKey: 'studentId',
  as: 'grades',
  scope: {
    userType: 'student'
  }
});

Grade.belongsTo(User, {
  foreignKey: 'studentId',
  as: 'student'
});

// Faculty -> Grade (One-to-Many) - who graded
User.hasMany(Grade, {
  foreignKey: 'gradedBy',
  as: 'gradedAssessments',
  scope: {
    userType: 'faculty'
  }
});

Grade.belongsTo(User, {
  foreignKey: 'gradedBy',
  as: 'gradedByFaculty'
});

// Notification relationships
// Sender -> Notification (One-to-Many)
User.hasMany(Notification, {
  foreignKey: 'senderId',
  as: 'sentNotifications'
});

Notification.belongsTo(User, {
  foreignKey: 'senderId',
  as: 'sender'
});

// Recipient -> Notification (One-to-Many)
User.hasMany(Notification, {
  foreignKey: 'recipientId',
  as: 'receivedNotifications'
});

Notification.belongsTo(User, {
  foreignKey: 'recipientId',
  as: 'recipient'
});

// University -> Notification (One-to-Many)
University.hasMany(Notification, {
  foreignKey: 'universityId',
  as: 'notifications'
});

Notification.belongsTo(University, {
  foreignKey: 'universityId',
  as: 'university'
});

// Department -> Notification (One-to-Many)
Department.hasMany(Notification, {
  foreignKey: 'departmentId',
  as: 'notifications'
});

Notification.belongsTo(Department, {
  foreignKey: 'departmentId',
  as: 'departmentInfo'
});

// BonafideCertificate relationships
// Student -> BonafideCertificate (One-to-Many)
User.hasMany(BonafideCertificate, {
  foreignKey: 'studentId',
  as: 'bonafideCertificates',
  scope: {
    userType: 'student'
  }
});

BonafideCertificate.belongsTo(User, {
  foreignKey: 'studentId',
  as: 'student'
});

// Issuer -> BonafideCertificate (One-to-Many)
User.hasMany(BonafideCertificate, {
  foreignKey: 'issuedBy',
  as: 'issuedCertificates'
});

BonafideCertificate.belongsTo(User, {
  foreignKey: 'issuedBy',
  as: 'issuer'
});

// Notification -> BonafideCertificate (One-to-One)
Notification.hasOne(BonafideCertificate, {
  foreignKey: 'requestId',
  as: 'bonafideCertificate'
});

BonafideCertificate.belongsTo(Notification, {
  foreignKey: 'requestId',
  as: 'request'
});

// Payment relationships
// Student -> Payment (One-to-Many)
User.hasMany(Payment, {
  foreignKey: 'studentId',
  as: 'payments'
});

Payment.belongsTo(User, {
  foreignKey: 'studentId',
  as: 'student'
});

// Payment collector -> Payment (One-to-Many)
User.hasMany(Payment, {
  foreignKey: 'collectedBy',
  as: 'collectedPayments'
});

Payment.belongsTo(User, {
  foreignKey: 'collectedBy',
  as: 'collector'
});

// Payment verifier -> Payment (One-to-Many)
User.hasMany(Payment, {
  foreignKey: 'verifiedBy',
  as: 'verifiedPayments'
});

Payment.belongsTo(User, {
  foreignKey: 'verifiedBy',
  as: 'verifier'
});

// Refund processor -> Payment (One-to-Many)
User.hasMany(Payment, {
  foreignKey: 'refundBy',
  as: 'processedRefunds'
});

Payment.belongsTo(User, {
  foreignKey: 'refundBy',
  as: 'refundProcessor'
});

// Job relationships
// User -> Job (One-to-Many) - creator
User.hasMany(Job, {
  foreignKey: 'createdBy',
  as: 'createdJobs'
});

Job.belongsTo(User, {
  foreignKey: 'createdBy',
  as: 'creator'
});

// User -> Job (One-to-Many) - updater
User.hasMany(Job, {
  foreignKey: 'updatedBy',
  as: 'updatedJobs'
});

Job.belongsTo(User, {
  foreignKey: 'updatedBy',
  as: 'updater'
});

// JobApplication relationships
// Student -> JobApplication (One-to-Many)
User.hasMany(JobApplication, {
  foreignKey: 'studentId',
  as: 'jobApplications',
  scope: {
    userType: 'student'
  }
});

JobApplication.belongsTo(User, {
  foreignKey: 'studentId',
  as: 'student'
});

// Job -> JobApplication (One-to-Many)
Job.hasMany(JobApplication, {
  foreignKey: 'jobId',
  as: 'applications'
});

JobApplication.belongsTo(Job, {
  foreignKey: 'jobId',
  as: 'job'
});

// Reviewer -> JobApplication (One-to-Many)
User.hasMany(JobApplication, {
  foreignKey: 'reviewedBy',
  as: 'reviewedApplications'
});

JobApplication.belongsTo(User, {
  foreignKey: 'reviewedBy',
  as: 'reviewer'
});

// Exam relationships
// User -> Exam (One-to-Many) - creator (admin/faculty)
User.hasMany(Exam, {
  foreignKey: 'createdBy',
  as: 'createdExams'
});

Exam.belongsTo(User, {
  foreignKey: 'createdBy',
  as: 'creator'
});

// User -> Exam (One-to-Many) - updater
User.hasMany(Exam, {
  foreignKey: 'updatedBy',
  as: 'updatedExams'
});

Exam.belongsTo(User, {
  foreignKey: 'updatedBy',
  as: 'updater'
});

// Exam -> Question (One-to-Many)
Exam.hasMany(Question, {
  foreignKey: 'examId',
  as: 'questions',
  onDelete: 'CASCADE'
});

Question.belongsTo(Exam, {
  foreignKey: 'examId',
  as: 'exam'
});

// Exam -> ExamSession (One-to-Many)
Exam.hasMany(ExamSession, {
  foreignKey: 'examId',
  as: 'sessions',
  onDelete: 'CASCADE'
});

ExamSession.belongsTo(Exam, {
  foreignKey: 'examId',
  as: 'exam'
});

// Student -> ExamSession (One-to-Many)
User.hasMany(ExamSession, {
  foreignKey: 'studentId',
  as: 'examSessions',
  scope: {
    userType: 'student'
  }
});

ExamSession.belongsTo(User, {
  foreignKey: 'studentId',
  as: 'student'
});

// ExamSession -> ExamResult (One-to-One)
ExamSession.hasOne(ExamResult, {
  foreignKey: 'examSessionId',
  as: 'result',
  onDelete: 'CASCADE'
});

ExamResult.belongsTo(ExamSession, {
  foreignKey: 'examSessionId',
  as: 'session'
});

// Exam -> ExamResult (One-to-Many)
Exam.hasMany(ExamResult, {
  foreignKey: 'examId',
  as: 'results'
});

ExamResult.belongsTo(Exam, {
  foreignKey: 'examId',
  as: 'exam'
});

// Student -> ExamResult (One-to-Many)
User.hasMany(ExamResult, {
  foreignKey: 'studentId',
  as: 'examResults',
  scope: {
    userType: 'student'
  }
});

ExamResult.belongsTo(User, {
  foreignKey: 'studentId',
  as: 'student'
});

// Grader -> ExamResult (One-to-Many)
User.hasMany(ExamResult, {
  foreignKey: 'gradedBy',
  as: 'gradedExamResults'
});

ExamResult.belongsTo(User, {
  foreignKey: 'gradedBy',
  as: 'grader'
});

// Reviewer -> ExamResult (One-to-Many)
User.hasMany(ExamResult, {
  foreignKey: 'reviewedBy',
  as: 'reviewedExamResults'
});

ExamResult.belongsTo(User, {
  foreignKey: 'reviewedBy',
  as: 'reviewer'
});

// ExamTimetable relationships
// University -> ExamTimetable (One-to-Many)
University.hasMany(ExamTimetable, {
  foreignKey: 'universityId',
  as: 'examTimetables'
});

ExamTimetable.belongsTo(University, {
  foreignKey: 'universityId',
  as: 'university'
});

// Department -> ExamTimetable (One-to-Many)
Department.hasMany(ExamTimetable, {
  foreignKey: 'departmentId',
  as: 'examTimetables'
});

ExamTimetable.belongsTo(Department, {
  foreignKey: 'departmentId',
  as: 'department'
});

// User -> ExamTimetable (One-to-Many) - who published
User.hasMany(ExamTimetable, {
  foreignKey: 'publishedBy',
  as: 'publishedTimetables'
});

ExamTimetable.belongsTo(User, {
  foreignKey: 'publishedBy',
  as: 'publisher'
});

// Coding associations
CodingProblem.hasMany(CodingTestCase, { foreignKey: 'problemId', as: 'testCases', onDelete: 'CASCADE' });
CodingTestCase.belongsTo(CodingProblem, { foreignKey: 'problemId', as: 'problem' });

User.hasMany(CodingSubmission, { foreignKey: 'studentId', as: 'codingSubmissions' });
CodingSubmission.belongsTo(User, { foreignKey: 'studentId', as: 'student' });
CodingProblem.hasMany(CodingSubmission, { foreignKey: 'problemId', as: 'submissions' });
CodingSubmission.belongsTo(CodingProblem, { foreignKey: 'problemId', as: 'problem' });

// PlacementResult associations
User.hasMany(PlacementResult, { foreignKey: 'studentId', as: 'placementResults' });
PlacementResult.belongsTo(User, { foreignKey: 'studentId', as: 'student' });
CodingProblem.hasMany(PlacementResult, { foreignKey: 'problemId', as: 'placementResults' });
PlacementResult.belongsTo(CodingProblem, { foreignKey: 'problemId', as: 'problem' });

// Document relationships
// User -> Document (One-to-Many) - uploaded by
User.hasMany(Document, {
  foreignKey: 'uploadedById',
  as: 'uploadedDocuments'
});

Document.belongsTo(User, {
  foreignKey: 'uploadedById',
  as: 'uploadedBy'
});

// User -> Document (One-to-One) - profile picture
User.belongsTo(Document, {
  foreignKey: 'profilePictureId',
  as: 'profilePicture'
});

// Initialize database
const initializeDatabase = async () => {
  try {
    // Enable sync to create tables (alter: false to avoid enum modification issues)
    await sequelize.sync({ force: false, alter: false });
    console.log('✅ Database models synchronized successfully');
    
    // Create default admin user if it doesn't exist
    await createDefaultUsers();
    
    // Seed universities and departments
    await seedUniversitiesAndDepartments();
    
    // Seed subjects and schedules
    await seedSubjectsAndSchedules();
    
  } catch (error) {
    console.error('❌ Error synchronizing database:', error);
    throw error;
  }
};

// Seed universities and departments
const seedUniversitiesAndDepartments = async () => {
  try {
    // Check if universities already exist
    const existingUniversities = await University.count();
    if (existingUniversities > 0) {
      console.log('✅ Universities and departments already seeded');
      return;
    }

    // Create Alard University
    const alardUniversity = await University.create({
      name: 'Alard University',
      code: 'ALRD',
      location: 'Pune, Maharashtra',
      type: 'Private',
      establishedYear: 2012,
      website: 'https://www.alarduniversity.edu.in',
      email: 'info@alarduniversity.edu.in',
      phone: '+91-20-1234567890',
      address: 'Alard University, Pune, Maharashtra, India',
      description: 'Alard University is a private university in Pune offering various engineering and technology programs.',
      isActive: true
    });

    // Create departments for Alard University
    const departments = [
      {
        universityId: alardUniversity.id,
        name: 'Computer Science and Engineering',
        code: 'CSE',
        fullName: 'Bachelor of Technology in Computer Science and Engineering',
        description: 'Comprehensive program covering software development, algorithms, and modern computing technologies.',
        annualFees: 180000.00,
        currency: 'INR',
        degree: 'B.Tech',
        duration: 4,
        totalSemesters: 8,
        specializations: ['Software Development', 'Web Technologies', 'Mobile App Development', 'Artificial Intelligence'],
        eligibilityCriteria: '10+2 with PCM, minimum 50% marks',
        facultyCount: 25,
        labFacilities: ['Programming Lab', 'Software Engineering Lab', 'AI/ML Lab', 'Project Lab'],
        intakeCapacity: 60,
        establishedYear: 2012,
        accreditation: 'NAAC A+',
        headOfDepartment: 'Dr. Rajesh Sharma',
        isActive: true
      },
      {
        universityId: alardUniversity.id,
        name: 'Cyber Security and Forensics',
        code: 'CSF',
        fullName: 'Bachelor of Technology in Cyber Security and Forensics',
        description: 'Specialized program focusing on cybersecurity, digital forensics, and information security.',
        annualFees: 185000.00,
        currency: 'INR',
        degree: 'B.Tech',
        duration: 4,
        totalSemesters: 8,
        specializations: ['Network Security', 'Digital Forensics', 'Ethical Hacking', 'Incident Response'],
        eligibilityCriteria: '10+2 with PCM, minimum 50% marks',
        facultyCount: 15,
        labFacilities: ['Cyber Security Lab', 'Digital Forensics Lab', 'Network Security Lab', 'Ethical Hacking Lab'],
        intakeCapacity: 30,
        establishedYear: 2015,
        accreditation: 'NAAC A+',
        headOfDepartment: 'Dr. Priya Singh',
        isActive: true
      },
      {
        universityId: alardUniversity.id,
        name: 'Artificial Intelligence and Data Science',
        code: 'AIDS',
        fullName: 'Bachelor of Technology in Artificial Intelligence and Data Science',
        description: 'Cutting-edge program in AI, machine learning, and data analytics.',
        annualFees: 190000.00,
        currency: 'INR',
        degree: 'B.Tech',
        duration: 4,
        totalSemesters: 8,
        specializations: ['Machine Learning', 'Data Analytics', 'Big Data', 'Natural Language Processing'],
        eligibilityCriteria: '10+2 with PCM, minimum 55% marks',
        facultyCount: 18,
        labFacilities: ['AI/ML Lab', 'Data Science Lab', 'Big Data Lab', 'Research Lab'],
        intakeCapacity: 60,
        establishedYear: 2018,
        accreditation: 'NAAC A+',
        headOfDepartment: 'Dr. Amit Mehta',
        isActive: true
      },
      {
        universityId: alardUniversity.id,
        name: 'Artificial Intelligence and Machine Learning',
        code: 'AIML',
        fullName: 'Bachelor of Technology in Artificial Intelligence and Machine Learning',
        description: 'Specialized program focusing on advanced AI techniques and machine learning algorithms.',
        annualFees: 190000.00,
        currency: 'INR',
        degree: 'B.Tech',
        duration: 4,
        totalSemesters: 8,
        specializations: ['Deep Learning', 'Neural Networks', 'Computer Vision', 'Robotics'],
        eligibilityCriteria: '10+2 with PCM, minimum 55% marks',
        facultyCount: 20,
        labFacilities: ['Deep Learning Lab', 'Computer Vision Lab', 'Neural Networks Lab', 'Robotics Lab'],
        intakeCapacity: 60,
        establishedYear: 2019,
        accreditation: 'NAAC A+',
        headOfDepartment: 'Dr. Kavita Agarwal',
        isActive: true
      },
      {
        universityId: alardUniversity.id,
        name: 'Civil Engineering',
        code: 'CE',
        fullName: 'Bachelor of Technology in Civil Engineering',
        description: 'Traditional engineering program covering construction, structures, and infrastructure.',
        annualFees: 160000.00,
        currency: 'INR',
        degree: 'B.Tech',
        duration: 4,
        totalSemesters: 8,
        specializations: ['Structural Engineering', 'Construction Management', 'Environmental Engineering', 'Transportation Engineering'],
        eligibilityCriteria: '10+2 with PCM, minimum 50% marks',
        facultyCount: 22,
        labFacilities: ['Structures Lab', 'Materials Lab', 'Surveying Lab', 'Environmental Lab'],
        intakeCapacity: 60,
        establishedYear: 2012,
        accreditation: 'NAAC A+, NBA',
        headOfDepartment: 'Dr. Suresh Malhotra',
        isActive: true
      },
      {
        universityId: alardUniversity.id,
        name: 'Electrical Engineering',
        code: 'EE',
        fullName: 'Bachelor of Technology in Electrical Engineering',
        description: 'Comprehensive program covering power systems, electronics, and electrical machines.',
        annualFees: 165000.00,
        currency: 'INR',
        degree: 'B.Tech',
        duration: 4,
        totalSemesters: 8,
        specializations: ['Power Systems', 'Electric Vehicles', 'Renewable Energy', 'Control Systems'],
        eligibilityCriteria: '10+2 with PCM, minimum 50% marks',
        facultyCount: 20,
        labFacilities: ['Power Systems Lab', 'Electric Machines Lab', 'Control Systems Lab', 'EV Lab'],
        intakeCapacity: 60,
        establishedYear: 2012,
        accreditation: 'NAAC A+, NBA',
        headOfDepartment: 'Dr. Ravi Pandey',
        isActive: true
      },
      {
        universityId: alardUniversity.id,
        name: 'Electronics & Telecommunication Engineering',
        code: 'ETC',
        fullName: 'Bachelor of Technology in Electronics & Telecommunication Engineering',
        description: 'Program focusing on electronics, communication systems, and signal processing.',
        annualFees: 170000.00,
        currency: 'INR',
        degree: 'B.Tech',
        duration: 4,
        totalSemesters: 8,
        specializations: ['Communication Systems', 'VLSI Design', 'Signal Processing', 'Embedded Systems'],
        eligibilityCriteria: '10+2 with PCM, minimum 50% marks',
        facultyCount: 18,
        labFacilities: ['Communication Lab', 'VLSI Lab', 'Signal Processing Lab', 'Embedded Systems Lab'],
        intakeCapacity: 60,
        establishedYear: 2013,
        accreditation: 'NAAC A+',
        headOfDepartment: 'Dr. Anjali Lee',
        isActive: true
      },
      {
        universityId: alardUniversity.id,
        name: 'Mechanical Engineering',
        code: 'ME',
        fullName: 'Bachelor of Technology in Mechanical Engineering',
        description: 'Traditional mechanical engineering with focus on smart manufacturing and automation.',
        annualFees: 158000.00,
        currency: 'INR',
        degree: 'B.Tech',
        duration: 4,
        totalSemesters: 8,
        specializations: ['Smart Manufacturing', 'Automotive Engineering', 'Robotics', 'Thermal Engineering'],
        eligibilityCriteria: '10+2 with PCM, minimum 50% marks',
        facultyCount: 25,
        labFacilities: ['Manufacturing Lab', 'CAD/CAM Lab', 'Thermal Lab', 'Robotics Lab'],
        intakeCapacity: 60,
        establishedYear: 2012,
        accreditation: 'NAAC A+, NBA',
        headOfDepartment: 'Dr. Vinay Kulkarni',
        isActive: true
      }
    ];

    // Insert departments
    const createdDepartments = await Department.bulkCreate(departments);
    
    console.log(`✅ Seeded 1 university and ${createdDepartments.length} departments`);
  } catch (error) {
    console.error('❌ Error seeding universities and departments:', error);
  }
};

// Seed subjects and schedules
const seedSubjectsAndSchedules = async () => {
  try {
    
    // Check if subjects already exist
    const existingSubjects = await Subject.count();
    if (existingSubjects > 0) {
      console.log('✅ Subjects already seeded');
      return;
    }

    // Get the university and departments for reference
    const alardUniversity = await University.findOne({ where: { code: 'ALRD' } });
    if (!alardUniversity) {
      console.log('❌ University not found, skipping subject seeding');
      return;
    }
    
    const departments = await Department.findAll({ where: { universityId: alardUniversity.id } });
    const departmentMap = {};
    departments.forEach(dept => {
      departmentMap[dept.code] = dept;
    });

    // Create subjects for Computer Science and Engineering
    const cseYear2Subjects = [
      { 
        name: 'Data Structures and Algorithms', 
        code: 'CS201', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['CSE']?.id,
        department: 'Computer Science and Engineering', 
        year: 2, 
        credits: 4 
      },
      { 
        name: 'Object Oriented Programming', 
        code: 'CS202', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['CSE']?.id,
        department: 'Computer Science and Engineering', 
        year: 2, 
        credits: 4 
      },
      { 
        name: 'Database Management Systems', 
        code: 'CS203', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['CSE']?.id,
        department: 'Computer Science and Engineering', 
        year: 2, 
        credits: 3 
      },
      { 
        name: 'Computer Networks', 
        code: 'CS204', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['CSE']?.id,
        department: 'Computer Science and Engineering', 
        year: 2, 
        credits: 3 
      },
      { 
        name: 'Digital Logic Design', 
        code: 'CS205', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['CSE']?.id,
        department: 'Computer Science and Engineering', 
        year: 2, 
        credits: 3 
      },
      { 
        name: 'Mathematics for Computing', 
        code: 'CS206', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['CSE']?.id,
        department: 'Computer Science and Engineering', 
        year: 2, 
        credits: 4 
      },
    ];

    // Create subjects for Cyber Security and Forensics
    const cyberYear2Subjects = [
      { 
        name: 'Network Security Fundamentals', 
        code: 'CY201', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['CSF']?.id,
        department: 'Cyber Security and Forensics', 
        year: 2, 
        credits: 4 
      },
      { 
        name: 'Digital Forensics', 
        code: 'CY202', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['CSF']?.id,
        department: 'Cyber Security and Forensics', 
        year: 2, 
        credits: 3 
      },
      { 
        name: 'Cryptography and Data Protection', 
        code: 'CY203', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['CSF']?.id,
        department: 'Cyber Security and Forensics', 
        year: 2, 
        credits: 4 
      },
      { 
        name: 'Ethical Hacking', 
        code: 'CY204', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['CSF']?.id,
        department: 'Cyber Security and Forensics', 
        year: 2, 
        credits: 3 
      },
      { 
        name: 'Information Security Management', 
        code: 'CY205', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['CSF']?.id,
        department: 'Cyber Security and Forensics', 
        year: 2, 
        credits: 3 
      },
    ];

    // Create subjects for AI and Data Science
    const aidsYear2Subjects = [
      { 
        name: 'Machine Learning Fundamentals', 
        code: 'AI201', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['AIDS']?.id,
        department: 'Artificial Intelligence and Data Science', 
        year: 2, 
        credits: 4 
      },
      { 
        name: 'Statistics for Data Science', 
        code: 'AI202', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['AIDS']?.id,
        department: 'Artificial Intelligence and Data Science', 
        year: 2, 
        credits: 4 
      },
      { 
        name: 'Python Programming for AI', 
        code: 'AI203', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['AIDS']?.id,
        department: 'Artificial Intelligence and Data Science', 
        year: 2, 
        credits: 3 
      },
      { 
        name: 'Data Visualization', 
        code: 'AI204', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['AIDS']?.id,
        department: 'Artificial Intelligence and Data Science', 
        year: 2, 
        credits: 3 
      },
      { 
        name: 'Database Systems for Analytics', 
        code: 'AI205', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['AIDS']?.id,
        department: 'Artificial Intelligence and Data Science', 
        year: 2, 
        credits: 3 
      },
    ];

    // Create subjects for AI and Machine Learning
    const aimlYear2Subjects = [
      { 
        name: 'Deep Learning', 
        code: 'ML201', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['AIML']?.id,
        department: 'Artificial Intelligence and Machine Learning', 
        year: 2, 
        credits: 4 
      },
      { 
        name: 'Pattern Recognition', 
        code: 'ML202', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['AIML']?.id,
        department: 'Artificial Intelligence and Machine Learning', 
        year: 2, 
        credits: 3 
      },
      { 
        name: 'Natural Language Processing', 
        code: 'ML203', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['AIML']?.id,
        department: 'Artificial Intelligence and Machine Learning', 
        year: 2, 
        credits: 4 
      },
      { 
        name: 'Computer Vision', 
        code: 'ML204', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['AIML']?.id,
        department: 'Artificial Intelligence and Machine Learning', 
        year: 2, 
        credits: 3 
      },
      { 
        name: 'Neural Networks', 
        code: 'ML205', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['AIML']?.id,
        department: 'Artificial Intelligence and Machine Learning', 
        year: 2, 
        credits: 4 
      },
    ];

    // Create subjects for Civil Engineering
    const civilYear2Subjects = [
      { 
        name: 'Strength of Materials', 
        code: 'CE201', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['CE']?.id,
        department: 'Civil Engineering', 
        year: 2, 
        credits: 4 
      },
      { 
        name: 'Fluid Mechanics', 
        code: 'CE202', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['CE']?.id,
        department: 'Civil Engineering', 
        year: 2, 
        credits: 4 
      },
      { 
        name: 'Surveying and Geomatics', 
        code: 'CE203', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['CE']?.id,
        department: 'Civil Engineering', 
        year: 2, 
        credits: 3 
      },
      { 
        name: 'Building Materials and Construction', 
        code: 'CE204', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['CE']?.id,
        department: 'Civil Engineering', 
        year: 2, 
        credits: 3 
      },
      { 
        name: 'Engineering Geology', 
        code: 'CE205', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['CE']?.id,
        department: 'Civil Engineering', 
        year: 2, 
        credits: 3 
      },
    ];

    // Create subjects for Electrical Engineering
    const eeYear2Subjects = [
      { 
        name: 'Electrical Circuit Analysis', 
        code: 'EE201', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['EE']?.id,
        department: 'Electrical Engineering', 
        year: 2, 
        credits: 4 
      },
      { 
        name: 'Power Systems', 
        code: 'EE202', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['EE']?.id,
        department: 'Electrical Engineering', 
        year: 2, 
        credits: 4 
      },
      { 
        name: 'Electric Machines', 
        code: 'EE203', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['EE']?.id,
        department: 'Electrical Engineering', 
        year: 2, 
        credits: 4 
      },
      { 
        name: 'Control Systems', 
        code: 'EE204', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['EE']?.id,
        department: 'Electrical Engineering', 
        year: 2, 
        credits: 3 
      },
      { 
        name: 'Electric Vehicle Technology', 
        code: 'EE205', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['EE']?.id,
        department: 'Electrical Engineering', 
        year: 2, 
        credits: 3 
      },
    ];

    // Create subjects for Electronics & Telecommunication Engineering
    const etYear2Subjects = [
      { 
        name: 'Analog Electronics', 
        code: 'ET201', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['ETC']?.id,
        department: 'Electronics & Telecommunication Engineering', 
        year: 2, 
        credits: 4 
      },
      { 
        name: 'Digital Signal Processing', 
        code: 'ET202', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['ETC']?.id,
        department: 'Electronics & Telecommunication Engineering', 
        year: 2, 
        credits: 4 
      },
      { 
        name: 'Communication Systems', 
        code: 'ET203', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['ETC']?.id,
        department: 'Electronics & Telecommunication Engineering', 
        year: 2, 
        credits: 4 
      },
      { 
        name: 'Microprocessors and Controllers', 
        code: 'ET204', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['ETC']?.id,
        department: 'Electronics & Telecommunication Engineering', 
        year: 2, 
        credits: 3 
      },
      { 
        name: 'Electromagnetic Fields', 
        code: 'ET205', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['ETC']?.id,
        department: 'Electronics & Telecommunication Engineering', 
        year: 2, 
        credits: 3 
      },
    ];

    // Create subjects for Mechanical Engineering
    const mechYear2Subjects = [
      { 
        name: 'Thermodynamics', 
        code: 'ME201', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['ME']?.id,
        department: 'Mechanical Engineering', 
        year: 2, 
        credits: 4 
      },
      { 
        name: 'Fluid Mechanics', 
        code: 'ME202', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['ME']?.id,
        department: 'Mechanical Engineering', 
        year: 2, 
        credits: 4 
      },
      { 
        name: 'Manufacturing Processes', 
        code: 'ME203', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['ME']?.id,
        department: 'Mechanical Engineering', 
        year: 2, 
        credits: 3 
      },
      { 
        name: 'Materials Science', 
        code: 'ME204', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['ME']?.id,
        department: 'Mechanical Engineering', 
        year: 2, 
        credits: 3 
      },
      { 
        name: 'Smart Manufacturing Technology', 
        code: 'ME205', 
        universityId: alardUniversity.id,
        departmentId: departmentMap['ME']?.id,
        department: 'Mechanical Engineering', 
        year: 2, 
        credits: 3 
      },
    ];

    // Insert subjects
    const allSubjects = [
      ...cseYear2Subjects, 
      ...cyberYear2Subjects, 
      ...aidsYear2Subjects, 
      ...aimlYear2Subjects, 
      ...civilYear2Subjects, 
      ...eeYear2Subjects, 
      ...etYear2Subjects, 
      ...mechYear2Subjects
    ];
    const createdSubjects = await Subject.bulkCreate(allSubjects);
    
    // Create schedules
    const schedules = [];
    
    // Computer Science and Engineering Schedule
    const cseSubjects = createdSubjects.filter(s => s.department === 'Computer Science and Engineering');
    if (cseSubjects.length > 0) {
      schedules.push(
        // Monday
        { subjectId: cseSubjects.find(s => s.name === 'Data Structures and Algorithms').id, dayOfWeek: 'monday', startTime: '09:00', endTime: '10:30', room: 'CS-101', teacher: 'Dr. Smith' },
        { subjectId: cseSubjects.find(s => s.name === 'Mathematics for Computing').id, dayOfWeek: 'monday', startTime: '11:00', endTime: '12:30', room: 'CS-201', teacher: 'Prof. Johnson' },
        
        // Tuesday
        { subjectId: cseSubjects.find(s => s.name === 'Object Oriented Programming').id, dayOfWeek: 'tuesday', startTime: '09:00', endTime: '10:30', room: 'CS-102', teacher: 'Dr. Brown' },
        { subjectId: cseSubjects.find(s => s.name === 'Digital Logic Design').id, dayOfWeek: 'tuesday', startTime: '14:00', endTime: '15:30', room: 'CS-Lab1', teacher: 'Prof. Davis' },
        
        // Wednesday
        { subjectId: cseSubjects.find(s => s.name === 'Database Management Systems').id, dayOfWeek: 'wednesday', startTime: '10:00', endTime: '11:30', room: 'CS-103', teacher: 'Dr. Wilson' },
        { subjectId: cseSubjects.find(s => s.name === 'Computer Networks').id, dayOfWeek: 'wednesday', startTime: '14:00', endTime: '15:30', room: 'CS-Lab2', teacher: 'Prof. Kumar' },
        
        // Thursday
        { subjectId: cseSubjects.find(s => s.name === 'Object Oriented Programming').id, dayOfWeek: 'thursday', startTime: '09:00', endTime: '10:30', room: 'CS-Lab3', teacher: 'Dr. Brown' },
        { subjectId: cseSubjects.find(s => s.name === 'Data Structures and Algorithms').id, dayOfWeek: 'thursday', startTime: '11:00', endTime: '12:30', room: 'CS-Lab4', teacher: 'Dr. Smith' },
        
        // Friday
        { subjectId: cseSubjects.find(s => s.name === 'Database Management Systems').id, dayOfWeek: 'friday', startTime: '09:00', endTime: '10:30', room: 'CS-Lab5', teacher: 'Dr. Wilson' },
        { subjectId: cseSubjects.find(s => s.name === 'Digital Logic Design').id, dayOfWeek: 'friday', startTime: '14:00', endTime: '15:30', room: 'CS-104', teacher: 'Prof. Davis' }
      );
    }

    // Cyber Security and Forensics Schedule
    const cyberSubjects = createdSubjects.filter(s => s.department === 'Cyber Security and Forensics');
    if (cyberSubjects.length > 0) {
      schedules.push(
        // Monday
        { subjectId: cyberSubjects.find(s => s.name === 'Network Security Fundamentals').id, dayOfWeek: 'monday', startTime: '09:00', endTime: '10:30', room: 'CY-101', teacher: 'Dr. Singh' },
        { subjectId: cyberSubjects.find(s => s.name === 'Information Security Management').id, dayOfWeek: 'monday', startTime: '11:00', endTime: '12:30', room: 'CY-102', teacher: 'Prof. Patel' },
        
        // Tuesday
        { subjectId: cyberSubjects.find(s => s.name === 'Digital Forensics').id, dayOfWeek: 'tuesday', startTime: '09:00', endTime: '10:30', room: 'CY-Lab1', teacher: 'Dr. Sharma' },
        { subjectId: cyberSubjects.find(s => s.name === 'Ethical Hacking').id, dayOfWeek: 'tuesday', startTime: '14:00', endTime: '15:30', room: 'CY-Lab2', teacher: 'Prof. Reddy' },
        
        // Wednesday
        { subjectId: cyberSubjects.find(s => s.name === 'Cryptography and Data Protection').id, dayOfWeek: 'wednesday', startTime: '10:00', endTime: '11:30', room: 'CY-103', teacher: 'Dr. Gupta' },
        
        // Thursday
        { subjectId: cyberSubjects.find(s => s.name === 'Network Security Fundamentals').id, dayOfWeek: 'thursday', startTime: '09:00', endTime: '10:30', room: 'CY-Lab3', teacher: 'Dr. Singh' },
        { subjectId: cyberSubjects.find(s => s.name === 'Digital Forensics').id, dayOfWeek: 'thursday', startTime: '14:00', endTime: '15:30', room: 'CY-104', teacher: 'Dr. Sharma' },
        
        // Friday
        { subjectId: cyberSubjects.find(s => s.name === 'Cryptography and Data Protection').id, dayOfWeek: 'friday', startTime: '09:00', endTime: '10:30', room: 'CY-Lab4', teacher: 'Dr. Gupta' }
      );
    }

    // AI and Data Science Schedule
    const aidsSubjects = createdSubjects.filter(s => s.department === 'Artificial Intelligence and Data Science');
    if (aidsSubjects.length > 0) {
      schedules.push(
        // Monday
        { subjectId: aidsSubjects.find(s => s.name === 'Machine Learning Fundamentals').id, dayOfWeek: 'monday', startTime: '09:00', endTime: '10:30', room: 'AI-101', teacher: 'Dr. Mehta' },
        { subjectId: aidsSubjects.find(s => s.name === 'Statistics for Data Science').id, dayOfWeek: 'monday', startTime: '11:00', endTime: '12:30', room: 'AI-102', teacher: 'Prof. Joshi' },
        
        // Tuesday
        { subjectId: aidsSubjects.find(s => s.name === 'Python Programming for AI').id, dayOfWeek: 'tuesday', startTime: '09:00', endTime: '10:30', room: 'AI-Lab1', teacher: 'Dr. Shah' },
        { subjectId: aidsSubjects.find(s => s.name === 'Data Visualization').id, dayOfWeek: 'tuesday', startTime: '14:00', endTime: '15:30', room: 'AI-Lab2', teacher: 'Prof. Rao' },
        
        // Wednesday
        { subjectId: aidsSubjects.find(s => s.name === 'Database Systems for Analytics').id, dayOfWeek: 'wednesday', startTime: '10:00', endTime: '11:30', room: 'AI-103', teacher: 'Dr. Verma' },
        { subjectId: aidsSubjects.find(s => s.name === 'Machine Learning Fundamentals').id, dayOfWeek: 'wednesday', startTime: '14:00', endTime: '15:30', room: 'AI-Lab3', teacher: 'Dr. Mehta' },
        
        // Thursday
        { subjectId: aidsSubjects.find(s => s.name === 'Python Programming for AI').id, dayOfWeek: 'thursday', startTime: '09:00', endTime: '10:30', room: 'AI-104', teacher: 'Dr. Shah' },
        { subjectId: aidsSubjects.find(s => s.name === 'Statistics for Data Science').id, dayOfWeek: 'thursday', startTime: '14:00', endTime: '15:30', room: 'AI-Lab4', teacher: 'Prof. Joshi' },
        
        // Friday
        { subjectId: aidsSubjects.find(s => s.name === 'Data Visualization').id, dayOfWeek: 'friday', startTime: '09:00', endTime: '10:30', room: 'AI-105', teacher: 'Prof. Rao' }
      );
    }

    // AI and Machine Learning Schedule
    const aimlSubjects = createdSubjects.filter(s => s.department === 'Artificial Intelligence and Machine Learning');
    if (aimlSubjects.length > 0) {
      schedules.push(
        // Monday
        { subjectId: aimlSubjects.find(s => s.name === 'Deep Learning').id, dayOfWeek: 'monday', startTime: '09:00', endTime: '10:30', room: 'ML-101', teacher: 'Dr. Agarwal' },
        { subjectId: aimlSubjects.find(s => s.name === 'Neural Networks').id, dayOfWeek: 'monday', startTime: '11:00', endTime: '12:30', room: 'ML-102', teacher: 'Prof. Mishra' },
        
        // Tuesday
        { subjectId: aimlSubjects.find(s => s.name === 'Pattern Recognition').id, dayOfWeek: 'tuesday', startTime: '09:00', endTime: '10:30', room: 'ML-Lab1', teacher: 'Dr. Saxena' },
        { subjectId: aimlSubjects.find(s => s.name === 'Computer Vision').id, dayOfWeek: 'tuesday', startTime: '14:00', endTime: '15:30', room: 'ML-Lab2', teacher: 'Prof. Tiwari' },
        
        // Wednesday
        { subjectId: aimlSubjects.find(s => s.name === 'Natural Language Processing').id, dayOfWeek: 'wednesday', startTime: '10:00', endTime: '11:30', room: 'ML-103', teacher: 'Dr. Bansal' },
        { subjectId: aimlSubjects.find(s => s.name === 'Deep Learning').id, dayOfWeek: 'wednesday', startTime: '14:00', endTime: '15:30', room: 'ML-Lab3', teacher: 'Dr. Agarwal' },
        
        // Thursday
        { subjectId: aimlSubjects.find(s => s.name === 'Pattern Recognition').id, dayOfWeek: 'thursday', startTime: '09:00', endTime: '10:30', room: 'ML-104', teacher: 'Dr. Saxena' },
        { subjectId: aimlSubjects.find(s => s.name === 'Neural Networks').id, dayOfWeek: 'thursday', startTime: '14:00', endTime: '15:30', room: 'ML-Lab4', teacher: 'Prof. Mishra' },
        
        // Friday
        { subjectId: aimlSubjects.find(s => s.name === 'Natural Language Processing').id, dayOfWeek: 'friday', startTime: '09:00', endTime: '10:30', room: 'ML-Lab5', teacher: 'Dr. Bansal' }
      );
    }

    // Civil Engineering Schedule
    const civilSubjects = createdSubjects.filter(s => s.department === 'Civil Engineering');
    if (civilSubjects.length > 0) {
      schedules.push(
        // Monday
        { subjectId: civilSubjects.find(s => s.name === 'Strength of Materials').id, dayOfWeek: 'monday', startTime: '09:00', endTime: '10:30', room: 'CE-101', teacher: 'Dr. Malhotra' },
        { subjectId: civilSubjects.find(s => s.name === 'Engineering Geology').id, dayOfWeek: 'monday', startTime: '11:00', endTime: '12:30', room: 'CE-102', teacher: 'Prof. Chopra' },
        
        // Tuesday
        { subjectId: civilSubjects.find(s => s.name === 'Fluid Mechanics').id, dayOfWeek: 'tuesday', startTime: '09:00', endTime: '10:30', room: 'CE-103', teacher: 'Dr. Bhatia' },
        { subjectId: civilSubjects.find(s => s.name === 'Building Materials and Construction').id, dayOfWeek: 'tuesday', startTime: '14:00', endTime: '15:30', room: 'CE-Lab1', teacher: 'Prof. Kapoor' },
        
        // Wednesday
        { subjectId: civilSubjects.find(s => s.name === 'Surveying and Geomatics').id, dayOfWeek: 'wednesday', startTime: '10:00', endTime: '11:30', room: 'CE-Lab2', teacher: 'Dr. Nair' },
        { subjectId: civilSubjects.find(s => s.name === 'Strength of Materials').id, dayOfWeek: 'wednesday', startTime: '14:00', endTime: '15:30', room: 'CE-Lab3', teacher: 'Dr. Malhotra' },
        
        // Thursday
        { subjectId: civilSubjects.find(s => s.name === 'Fluid Mechanics').id, dayOfWeek: 'thursday', startTime: '09:00', endTime: '10:30', room: 'CE-Lab4', teacher: 'Dr. Bhatia' },
        { subjectId: civilSubjects.find(s => s.name === 'Engineering Geology').id, dayOfWeek: 'thursday', startTime: '14:00', endTime: '15:30', room: 'CE-104', teacher: 'Prof. Chopra' },
        
        // Friday
        { subjectId: civilSubjects.find(s => s.name === 'Surveying and Geomatics').id, dayOfWeek: 'friday', startTime: '09:00', endTime: '10:30', room: 'CE-105', teacher: 'Dr. Nair' }
      );
    }

    // Electrical Engineering Schedule
    const eeSubjects = createdSubjects.filter(s => s.department === 'Electrical Engineering');
    if (eeSubjects.length > 0) {
      schedules.push(
        // Monday
        { subjectId: eeSubjects.find(s => s.name === 'Electrical Circuit Analysis').id, dayOfWeek: 'monday', startTime: '09:00', endTime: '10:30', room: 'EE-101', teacher: 'Dr. Pandey' },
        { subjectId: eeSubjects.find(s => s.name === 'Control Systems').id, dayOfWeek: 'monday', startTime: '11:00', endTime: '12:30', room: 'EE-102', teacher: 'Prof. Arora' },
        
        // Tuesday
        { subjectId: eeSubjects.find(s => s.name === 'Power Systems').id, dayOfWeek: 'tuesday', startTime: '09:00', endTime: '10:30', room: 'EE-103', teacher: 'Dr. Sinha' },
        { subjectId: eeSubjects.find(s => s.name === 'Electric Vehicle Technology').id, dayOfWeek: 'tuesday', startTime: '14:00', endTime: '15:30', room: 'EE-Lab1', teacher: 'Prof. Jain' },
        
        // Wednesday
        { subjectId: eeSubjects.find(s => s.name === 'Electric Machines').id, dayOfWeek: 'wednesday', startTime: '10:00', endTime: '11:30', room: 'EE-Lab2', teacher: 'Dr. Dubey' },
        { subjectId: eeSubjects.find(s => s.name === 'Electrical Circuit Analysis').id, dayOfWeek: 'wednesday', startTime: '14:00', endTime: '15:30', room: 'EE-Lab3', teacher: 'Dr. Pandey' },
        
        // Thursday
        { subjectId: eeSubjects.find(s => s.name === 'Power Systems').id, dayOfWeek: 'thursday', startTime: '09:00', endTime: '10:30', room: 'EE-Lab4', teacher: 'Dr. Sinha' },
        { subjectId: eeSubjects.find(s => s.name === 'Control Systems').id, dayOfWeek: 'thursday', startTime: '14:00', endTime: '15:30', room: 'EE-104', teacher: 'Prof. Arora' },
        
        // Friday
        { subjectId: eeSubjects.find(s => s.name === 'Electric Machines').id, dayOfWeek: 'friday', startTime: '09:00', endTime: '10:30', room: 'EE-105', teacher: 'Dr. Dubey' }
      );
    }

    // Electronics & Telecommunication Engineering Schedule
    const etSubjects = createdSubjects.filter(s => s.department === 'Electronics & Telecommunication Engineering');
    if (etSubjects.length > 0) {
      schedules.push(
        // Monday
        { subjectId: etSubjects.find(s => s.name === 'Analog Electronics').id, dayOfWeek: 'monday', startTime: '09:00', endTime: '10:30', room: 'ET-101', teacher: 'Dr. Lee' },
        { subjectId: etSubjects.find(s => s.name === 'Electromagnetic Fields').id, dayOfWeek: 'monday', startTime: '11:00', endTime: '12:30', room: 'ET-102', teacher: 'Prof. Taylor' },
        
        // Tuesday
        { subjectId: etSubjects.find(s => s.name === 'Digital Signal Processing').id, dayOfWeek: 'tuesday', startTime: '09:00', endTime: '10:30', room: 'ET-103', teacher: 'Dr. Anderson' },
        { subjectId: etSubjects.find(s => s.name === 'Microprocessors and Controllers').id, dayOfWeek: 'tuesday', startTime: '14:00', endTime: '15:30', room: 'ET-Lab1', teacher: 'Prof. White' },
        
        // Wednesday
        { subjectId: etSubjects.find(s => s.name === 'Communication Systems').id, dayOfWeek: 'wednesday', startTime: '10:00', endTime: '11:30', room: 'ET-104', teacher: 'Dr. Garcia' },
        { subjectId: etSubjects.find(s => s.name === 'Analog Electronics').id, dayOfWeek: 'wednesday', startTime: '14:00', endTime: '15:30', room: 'ET-Lab2', teacher: 'Dr. Lee' },
        
        // Thursday
        { subjectId: etSubjects.find(s => s.name === 'Digital Signal Processing').id, dayOfWeek: 'thursday', startTime: '09:00', endTime: '10:30', room: 'ET-Lab3', teacher: 'Dr. Anderson' },
        { subjectId: etSubjects.find(s => s.name === 'Electromagnetic Fields').id, dayOfWeek: 'thursday', startTime: '14:00', endTime: '15:30', room: 'ET-105', teacher: 'Prof. Taylor' },
        
        // Friday
        { subjectId: etSubjects.find(s => s.name === 'Communication Systems').id, dayOfWeek: 'friday', startTime: '09:00', endTime: '10:30', room: 'ET-Lab4', teacher: 'Dr. Garcia' }
      );
    }

    // Mechanical Engineering Schedule
    const mechSubjects = createdSubjects.filter(s => s.department === 'Mechanical Engineering');
    if (mechSubjects.length > 0) {
      schedules.push(
        // Monday
        { subjectId: mechSubjects.find(s => s.name === 'Thermodynamics').id, dayOfWeek: 'monday', startTime: '09:00', endTime: '10:30', room: 'ME-101', teacher: 'Dr. Kulkarni' },
        { subjectId: mechSubjects.find(s => s.name === 'Materials Science').id, dayOfWeek: 'monday', startTime: '11:00', endTime: '12:30', room: 'ME-102', teacher: 'Prof. Desai' },
        
        // Tuesday
        { subjectId: mechSubjects.find(s => s.name === 'Fluid Mechanics').id, dayOfWeek: 'tuesday', startTime: '09:00', endTime: '10:30', room: 'ME-103', teacher: 'Dr. Patil' },
        { subjectId: mechSubjects.find(s => s.name === 'Smart Manufacturing Technology').id, dayOfWeek: 'tuesday', startTime: '14:00', endTime: '15:30', room: 'ME-Lab1', teacher: 'Prof. Bhagat' },
        
        // Wednesday
        { subjectId: mechSubjects.find(s => s.name === 'Manufacturing Processes').id, dayOfWeek: 'wednesday', startTime: '10:00', endTime: '11:30', room: 'ME-Lab2', teacher: 'Dr. Shinde' },
        { subjectId: mechSubjects.find(s => s.name === 'Thermodynamics').id, dayOfWeek: 'wednesday', startTime: '14:00', endTime: '15:30', room: 'ME-Lab3', teacher: 'Dr. Kulkarni' },
        
        // Thursday
        { subjectId: mechSubjects.find(s => s.name === 'Fluid Mechanics').id, dayOfWeek: 'thursday', startTime: '09:00', endTime: '10:30', room: 'ME-Lab4', teacher: 'Dr. Patil' },
        { subjectId: mechSubjects.find(s => s.name === 'Materials Science').id, dayOfWeek: 'thursday', startTime: '14:00', endTime: '15:30', room: 'ME-104', teacher: 'Prof. Desai' },
        
        // Friday
        { subjectId: mechSubjects.find(s => s.name === 'Manufacturing Processes').id, dayOfWeek: 'friday', startTime: '09:00', endTime: '10:30', room: 'ME-105', teacher: 'Dr. Shinde' }
      );
    }

    // Insert schedules
    await Schedule.bulkCreate(schedules);
    
    console.log(`✅ Seeded ${createdSubjects.length} subjects and ${schedules.length} schedules`);
  } catch (error) {
    console.error('❌ Error seeding subjects and schedules:', error);
  }
};

// Create default users for testing
const createDefaultUsers = async () => {
  try {
    console.log('🔐 Creating demo authentication credentials...');
    
    // ==== ADMIN USERS ====
    const adminExists = await User.findOne({ where: { email: 'admin@unispider.com' } });
    if (!adminExists) {
      await User.create({
        email: 'admin@unispider.com',
        password: '123456',
        userType: 'admin',
        universityCode: 'ADM001',
        firstName: 'System',
        lastName: 'Administrator',
        personalNumber: '9876543200',
        address: 'Admin Office, Alard University, Pune'
      });
      console.log('👑 Admin user created: admin@unispider.com / 123456');
    }

    // ==== FACULTY USERS ====
    
    // Principal
    const principalExists = await User.findOne({ where: { email: 'principal@unispider.com' } });
    if (!principalExists) {
      await User.create({
        email: 'principal@unispider.com',
        password: '123456',
        userType: 'faculty',
        facultyRole: 'principal',
        universityCode: 'PRN001',
        firstName: 'Dr. Rajesh',
        lastName: 'Kumar',
        employeeId: 'PRN-2024-001',
        personalNumber: '9876543201',
        address: 'Faculty Quarters, Alard University, Pune'
      });
      console.log('🎓 Principal created: principal@unispider.com / 123456');
    }

    // HOD - Computer Science
    const hodCSEExists = await User.findOne({ where: { email: 'hod.cse@unispider.com' } });
    if (!hodCSEExists) {
      await User.create({
        email: 'hod.cse@unispider.com',
        password: '123456',
        userType: 'faculty',
        facultyRole: 'hod',
        universityCode: 'CSE001',
        firstName: 'Dr. Priya',
        lastName: 'Sharma',
        employeeId: 'CSE-2024-001',
        department: 'Computer Science and Engineering',
        personalNumber: '9876543202',
        address: 'CSE Department, Alard University, Pune'
      });
      console.log('👨‍🏫 HOD CSE created: hod.cse@unispider.com / 123456');
    }

    // Regular Faculty - Computer Science
    const facultyExists = await User.findOne({ where: { email: 'faculty@unispider.com' } });
    if (!facultyExists) {
      await User.create({
        email: 'faculty@unispider.com',
        password: '123456',
        userType: 'faculty',
        facultyRole: 'faculty',
        universityCode: 'FAC001',
        firstName: 'Prof. Amit',
        lastName: 'Patel',
        employeeId: 'CSE-2024-002',
        department: 'Computer Science and Engineering',
        personalNumber: '9876543203',
        address: 'Faculty Block B, Alard University, Pune'
      });
      console.log('👨‍💼 Faculty created: faculty@unispider.com / 123456');
    }

    // ==== STUDENT USERS ====
    
    // CSE Student - Final Year
    const studentExists = await User.findOne({ where: { email: 'student@unispider.com' } });
    if (!studentExists) {
      await User.create({
        email: 'student@unispider.com',
        password: '123456',
        userType: 'student',
        universityCode: 'STU001',
        firstName: 'Rahul',
        lastName: 'Verma',
        department: 'Computer Science and Engineering',
        year: 4,
        semester: 7,
        studentId: 'STU2021001',
        rollNumber: 'CSE2021001',
        totalFees: 720000.00, // 4 years total
        scholarship: '25',
        payableFees: 540000.00, // 25% scholarship
        paidAmount: 450000.00, // Almost paid up
        admissionDate: new Date('2021-07-15'),
        personalNumber: '9876543210',
        parentNumber: '9876543211',
        address: '123 Student Colony, Pune, Maharashtra - 411001',
        dateOfBirth: new Date('2002-05-15'),
        gender: 'Male'
      });
      console.log('👨‍🎓 CSE Student created: student@unispider.com / 123456');
    }

    // CSE Student - Second Year
    const student2Exists = await User.findOne({ where: { email: 'student2@unispider.com' } });
    if (!student2Exists) {
      await User.create({
        email: 'student2@unispider.com',
        password: '123456',
        userType: 'student',
        universityCode: 'STU002',
        firstName: 'Priya',
        lastName: 'Singh',
        department: 'Computer Science and Engineering',
        year: 2,
        semester: 3,
        studentId: 'STU2023001',
        rollNumber: 'CSE2023001',
        totalFees: 360000.00, // 2 years so far
        scholarship: '50',
        payableFees: 180000.00, // 50% scholarship
        paidAmount: 90000.00, // Half paid
        admissionDate: new Date('2023-07-15'),
        personalNumber: '9876543220',
        parentNumber: '9876543221',
        address: '456 University Road, Pune, Maharashtra - 411002',
        dateOfBirth: new Date('2003-08-22'),
        gender: 'Female'
      });
      console.log('👩‍🎓 CSE Student 2 created: student2@unispider.com / 123456');
    }

    // AIDS Student
    const aidsStudentExists = await User.findOne({ where: { email: 'aids.student@unispider.com' } });
    if (!aidsStudentExists) {
      await User.create({
        email: 'aids.student@unispider.com',
        password: '123456',
        userType: 'student',
        universityCode: 'STU003',
        firstName: 'Arjun',
        lastName: 'Mehta',
        department: 'Artificial Intelligence and Data Science',
        year: 3,
        semester: 5,
        studentId: 'STU2022001',
        rollNumber: 'AIDS2022001',
        totalFees: 570000.00, // 3 years at higher fees
        scholarship: '0',
        payableFees: 570000.00, // No scholarship
        paidAmount: 380000.00,
        admissionDate: new Date('2022-07-15'),
        personalNumber: '9876543230',
        parentNumber: '9876543231',
        address: '789 Tech Park, Pune, Maharashtra - 411003',
        dateOfBirth: new Date('2001-12-10'),
        gender: 'Male'
      });
      console.log('🤖 AIDS Student created: aids.student@unispider.com / 123456');
    }

    // Mechanical Engineering Student with Backlog
    const mechStudentExists = await User.findOne({ where: { email: 'mech.student@unispider.com' } });
    if (!mechStudentExists) {
      await User.create({
        email: 'mech.student@unispider.com',
        password: '123456',
        userType: 'student',
        universityCode: 'STU004',
        firstName: 'Vikram',
        lastName: 'Joshi',
        department: 'Mechanical Engineering',
        year: 3,
        semester: 6,
        studentId: 'STU2022002',
        rollNumber: 'MECH2022002',
        totalFees: 540000.00,
        scholarship: '25',
        payableFees: 405000.00,
        paidAmount: 270000.00,
        admissionDate: new Date('2022-07-15'),
        personalNumber: '9876543240',
        parentNumber: '9876543241',
        address: '321 Industrial Area, Pune, Maharashtra - 411004',
        dateOfBirth: new Date('2002-03-18'),
        gender: 'Male',
        hasBacklog: 'yes',
        backlogSubjects: 'Thermodynamics, Fluid Mechanics'
      });
      console.log('⚙️ Mechanical Student created: mech.student@unispider.com / 123456');
    }

    console.log('');
    console.log('🎉 === DEMO AUTHENTICATION CREDENTIALS READY! ===');
    console.log('');
    console.log('👑 ADMIN:');
    console.log('   📧 admin@unispider.com');
    console.log('   🔑 123456');
    console.log('');
    console.log('👨‍🏫 FACULTY:');
    console.log('   📧 principal@unispider.com    🔑 123456  (Principal)');
    console.log('   📧 hod.cse@unispider.com      🔑 123456  (HOD - CSE)');
    console.log('   📧 faculty@unispider.com      🔑 123456  (Regular Faculty)');
    console.log('');
    console.log('👨‍🎓 STUDENTS:');
    console.log('   📧 student@unispider.com      🔑 123456  (CSE Final Year)');
    console.log('   📧 student2@unispider.com     🔑 123456  (CSE 2nd Year)');
    console.log('   📧 aids.student@unispider.com 🔑 123456  (AIDS 3rd Year)');
    console.log('   📧 mech.student@unispider.com 🔑 123456  (Mechanical with Backlog)');
    console.log('');
    console.log('🔗 Login URL: POST /api/auth/login');
    console.log('📄 Request Body: { "email": "user@unispider.com", "password": "123456" }');
    console.log('');
    
  } catch (error) {
    console.error('❌ Error creating default users:', error);
  }
};

module.exports = {
  sequelize,
  User,
  Subject,
  Schedule,
  University,
  Department,
  Course,
  Enrollment,
  Attendance,
  Grade,
  Notification,
  Payment,
  Job,
  JobApplication,
  BonafideCertificate,
  Exam,
  Question,
  ExamSession,
  ExamResult,
  ExamTimetable,
  AttendanceSession,
  BankQuestion,
  CodingProblem,
  CodingTestCase,
  CodingSubmission,
  WeeklyTest,
  PlacementResult,
  Document,
  initializeDatabase,
};
