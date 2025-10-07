const { Job, User } = require('./models');
const { Op } = require('sequelize');

const debugFiltering = async () => {
  try {
    // Get the student user
    const student = await User.findOne({ where: { email: 'student@unispider.com' } });
    console.log('👨‍🎓 Student Details:');
    console.log(`ID: ${student.id}`);
    console.log(`Email: ${student.email}`);
    console.log(`Department: "${student.department}"`);
    console.log(`Year: ${student.year}`);
    console.log(`User Type: ${student.userType}`);
    
    // Get the job
    const job = await Job.findByPk(3);
    console.log('\n💼 Job Details:');
    console.log(`ID: ${job.id}`);
    console.log(`Title: ${job.jobTitle}`);
    console.log(`Status: ${job.status}`);
    console.log(`Eligible Departments: ${job.eligibleDepartments}`);
    console.log(`Eligible Years: ${job.eligibleYears}`);
    console.log(`Is Active: ${job.isActive}`);
    
    // Test the filtering conditions manually
    const studentDept = student.department;
    const studentYear = student.year;
    
    console.log('\n🔍 Testing Filter Conditions:');
    console.log(`Looking for department: "${studentDept}"`);
    console.log(`Looking for year: ${studentYear}`);
    
    // Department conditions
    const deptConditions = [];
    if (studentDept) {
      deptConditions.push(
        { eligibleDepartments: { [Op.is]: null } }, // No restriction (all departments)
        { eligibleDepartments: { [Op.like]: `%${studentDept}%` } } // JSON contains the department
      );
    }
    console.log(`Department conditions: ${JSON.stringify(deptConditions, null, 2)}`);
    
    // Year conditions
    const yearConditions = [];
    if (studentYear) {
      yearConditions.push(
        { eligibleYears: { [Op.is]: null } }, // No restriction (all years)
        { eligibleYears: { [Op.like]: `%${studentYear}%` } } // JSON contains the year
      );
    }
    console.log(`Year conditions: ${JSON.stringify(yearConditions, null, 2)}`);
    
    // Build the complete where clause
    const whereClause = {
      isActive: true,
      status: 'Published',
      applicationDeadline: {
        [Op.gte]: new Date()
      }
    };
    
    if (deptConditions.length > 0 && yearConditions.length > 0) {
      whereClause[Op.and] = [
        { [Op.or]: deptConditions },
        { [Op.or]: yearConditions }
      ];
    }
    
    console.log('\n🔍 Final Where Clause:');
    console.log(JSON.stringify(whereClause, null, 2));
    
    // Test the query
    const jobs = await Job.findAll({ 
      where: whereClause,
      attributes: ['id', 'jobTitle', 'companyName', 'status', 'eligibleDepartments', 'eligibleYears']
    });
    
    console.log(`\n📋 Query Results: ${jobs.length} jobs found`);
    jobs.forEach(job => {
      console.log(`- ${job.jobTitle} (ID: ${job.id}) - Status: ${job.status}`);
      console.log(`  Eligible Departments: ${job.eligibleDepartments}`);
      console.log(`  Eligible Years: ${job.eligibleYears}`);
    });
    
  } catch (error) {
    console.error('❌ Error in debug:', error);
  } finally {
    process.exit(0);
  }
};

debugFiltering();
