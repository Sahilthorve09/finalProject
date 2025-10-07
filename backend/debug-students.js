require('dotenv').config();
const { User } = require('./models');

async function debugStudents() {
  try {
    console.log('🔍 Checking database for students...');
    
    // Check all users
    const allUsers = await User.findAll({
      attributes: ['id', 'email', 'userType', 'firstName', 'lastName', 'department', 'totalFees', 'payableFees', 'paidAmount', 'isActive']
    });
    
    console.log(`📊 Total users in database: ${allUsers.length}`);
    console.log('All users:', allUsers.map(u => u.toJSON()));
    
    // Check specifically students
    const students = await User.findAll({
      where: { 
        userType: 'student',
        isActive: true
      },
      attributes: ['id', 'email', 'firstName', 'lastName', 'department', 'totalFees', 'payableFees', 'paidAmount']
    });
    
    console.log(`👨‍🎓 Students found: ${students.length}`);
    console.log('Students:', students.map(s => s.toJSON()));
    
    // Create more test students for testing
    if (students.length < 8) {
      console.log('🔧 Creating additional test students...');
      
      const testStudents = [
        {
          email: 'john.doe@student.com',
          password: '123456',
          userType: 'student',
          universityCode: 'STU002',
          firstName: 'John',
          lastName: 'Doe',
          department: 'Computer Science and Engineering',
          year: 2,
          semester: 3,
          studentId: 'STU2024002',
          rollNumber: 'CSE2024002',
          totalFees: 180000.00,
          scholarship: '0',
          payableFees: 180000.00,
          paidAmount: 75000.00,
          admissionDate: new Date('2023-07-15'),
          personalNumber: '9876543212',
          parentNumber: '9876543213',
          address: '456 Student Colony, Pune, Maharashtra - 411002',
          dateOfBirth: new Date('2002-03-20'),
          isActive: true
        },
        {
          email: 'jane.smith@student.com',
          password: '123456',
          userType: 'student',
          universityCode: 'STU003',
          firstName: 'Jane',
          lastName: 'Smith',
          department: 'Artificial Intelligence and Data Science',
          year: 3,
          semester: 5,
          studentId: 'STU2024003',
          rollNumber: 'AIDS2024003',
          totalFees: 190000.00,
          scholarship: '25',
          payableFees: 142500.00,
          paidAmount: 142500.00,
          admissionDate: new Date('2022-07-15'),
          personalNumber: '9876543214',
          parentNumber: '9876543215',
          address: '789 Student Colony, Pune, Maharashtra - 411003',
          dateOfBirth: new Date('2001-12-10'),
          isActive: true
        },
        {
          email: 'mike.wilson@student.com',
          password: '123456',
          userType: 'student',
          universityCode: 'STU004',
          firstName: 'Mike',
          lastName: 'Wilson',
          department: 'Cyber Security and Forensics',
          year: 1,
          semester: 2,
          studentId: 'STU2024004',
          rollNumber: 'CSF2024004',
          totalFees: 185000.00,
          scholarship: '50',
          payableFees: 92500.00,
          paidAmount: 30000.00,
          admissionDate: new Date('2024-07-15'),
          personalNumber: '9876543216',
          parentNumber: '9876543217',
          address: '321 Student Colony, Pune, Maharashtra - 411004',
          dateOfBirth: new Date('2003-08-05'),
          isActive: true
        },
        {
          email: 'sarah.brown@student.com',
          password: '123456',
          userType: 'student',
          universityCode: 'STU005',
          firstName: 'Sarah',
          lastName: 'Brown',
          department: 'Mechanical Engineering',
          year: 4,
          semester: 7,
          studentId: 'STU2024005',
          rollNumber: 'ME2024005',
          totalFees: 158000.00,
          scholarship: '0',
          payableFees: 158000.00,
          paidAmount: 0.00,
          admissionDate: new Date('2021-07-15'),
          personalNumber: '9876543218',
          parentNumber: '9876543219',
          address: '654 Student Colony, Pune, Maharashtra - 411005',
          dateOfBirth: new Date('2000-05-25'),
          isActive: true
        },
        {
          email: 'alex.johnson@student.com',
          password: '123456',
          userType: 'student',
          universityCode: 'STU006',
          firstName: 'Alex',
          lastName: 'Johnson',
          department: 'Electronics & Telecommunication Engineering',
          year: 2,
          semester: 4,
          studentId: 'STU2024006',
          rollNumber: 'ETC2024006',
          totalFees: 170000.00,
          scholarship: '25',
          payableFees: 127500.00,
          paidAmount: 50000.00,
          admissionDate: new Date('2023-07-15'),
          personalNumber: '9876543220',
          parentNumber: '9876543221',
          address: '987 Student Colony, Pune, Maharashtra - 411006',
          dateOfBirth: new Date('2002-11-15'),
          isActive: true
        }
      ];
      
      for (const studentData of testStudents) {
        try {
          const existingStudent = await User.findOne({ where: { email: studentData.email } });
          if (!existingStudent) {
            await User.create(studentData);
            console.log(`✅ Created student: ${studentData.firstName} ${studentData.lastName}`);
          } else {
            console.log(`⏭️  Student already exists: ${studentData.firstName} ${studentData.lastName}`);
          }
        } catch (error) {
          console.log(`❌ Error creating student ${studentData.firstName}: ${error.message}`);
        }
      }
    }
    
    // Check again after creation
    const updatedStudents = await User.findAll({
      where: { 
        userType: 'student',
        isActive: true
      },
      attributes: ['id', 'email', 'firstName', 'lastName', 'department', 'totalFees', 'payableFees', 'paidAmount']
    });
    
    console.log(`👨‍🎓 Final student count: ${updatedStudents.length}`);
    console.log('Final students:', updatedStudents.map(s => s.toJSON()));
    
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

debugStudents();
