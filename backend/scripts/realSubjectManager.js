require('dotenv').config({ path: require('path').resolve(__dirname, '..', '.env') });

const { sequelize } = require('../config/database');
const { University, Department, Subject, Course } = require('../models');

class SubjectManager {
  constructor() {
    this.universityId = null;
    this.departments = [];
  }

  async initialize() {
    console.log('🔄 Connecting to database...');
    await sequelize.authenticate();
    console.log('✅ Database connected');

    // Get the university (assuming Alard for now)
    const uni = await University.findOne({ where: { code: 'ALRD' } });
    if (!uni) {
      throw new Error('University not found');
    }
    this.universityId = uni.id;
    console.log(`📚 Using university: ${uni.name} (${uni.code})`);

    // Get all departments
    this.departments = await Department.findAll({ 
      where: { universityId: this.universityId, isActive: true } 
    });
    console.log(`🏢 Found ${this.departments.length} departments`);
  }

  async removeAllExistingSubjects() {
    console.log('🗑️  Removing existing subjects...');
    
    // First remove related courses
    const existingCourses = await Course.count();
    if (existingCourses > 0) {
      await Course.destroy({ where: {} });
      console.log(`   Removed ${existingCourses} existing courses`);
    }
    
    // Then remove subjects
    const existingSubjects = await Subject.count();
    if (existingSubjects > 0) {
      await Subject.destroy({ where: {} });
      console.log(`   Removed ${existingSubjects} existing subjects`);
    }
    
    console.log('✅ Cleanup complete');
  }

  async addCommonYear1Subjects(subjects) {
    console.log('📖 Adding Year 1 common subjects...');
    
    for (const dept of this.departments) {
      for (const subjectData of subjects) {
        // Calculate total credits (Theory + Practical + Termwork)
        const theoryCredits = subjectData.theoryCredits || 0;
        const practicalCredits = subjectData.practicalCredits || 0;
        const termworkCredits = subjectData.termworkCredits || 0;
        const totalCredits = theoryCredits + practicalCredits + termworkCredits;
        
        const subject = await Subject.create({
          name: subjectData.name,
          code: `${dept.code}${subjectData.code}`, // Prefix with department code
          universityId: this.universityId,
          departmentId: dept.id,
          department: dept.name,
          year: subjectData.year,
          semester: subjectData.semester,
          theoryCredits: theoryCredits,
          practicalCredits: practicalCredits,
          termworkCredits: termworkCredits,
          totalCredits: totalCredits,
          hasPractical: practicalCredits > 0,
          courseType: subjectData.courseType,
          alternateGroup: subjectData.alternateGroup,
          theoryHours: subjectData.theoryHours,
          termworkHours: subjectData.termworkHours,
          practicalHours: subjectData.practicalHours,
          credits: subjectData.credits || totalCredits, // For backward compatibility
          isActive: true,
        });
        
        const creditsBreakdown = [];
        if (theoryCredits > 0) creditsBreakdown.push(`L:${theoryCredits}`);
        if (termworkCredits > 0) creditsBreakdown.push(`T:${termworkCredits}`);
        if (practicalCredits > 0) creditsBreakdown.push(`P:${practicalCredits}`);
        const creditsInfo = ` (${creditsBreakdown.join(' + ')} = ${totalCredits})`;
        const typeInfo = subjectData.courseType ? ` [${subjectData.courseType}]` : '';
        console.log(`   Created: ${subject.code} - ${subject.name}${typeInfo} for ${dept.code}${creditsInfo}`);
      }
    }
    
    console.log('✅ Year 1 common subjects added for all departments');
  }

  async addDepartmentSpecificSubjects(departmentCode, subjects) {
    console.log(`📗 Adding subjects for department: ${departmentCode}`);
    
    const dept = this.departments.find(d => d.code === departmentCode);
    if (!dept) {
      throw new Error(`Department ${departmentCode} not found`);
    }

    for (const subjectData of subjects) {
      // Calculate total credits (Theory + Practical + Termwork)
      const theoryCredits = subjectData.theoryCredits || 0;
      const practicalCredits = subjectData.practicalCredits || 0;
      const termworkCredits = subjectData.termworkCredits || 0;
      const totalCredits = theoryCredits + practicalCredits + termworkCredits;
      
      const subject = await Subject.create({
        name: subjectData.name,
        code: subjectData.code,
        universityId: this.universityId,
        departmentId: dept.id,
        department: dept.name,
        year: subjectData.year,
        semester: subjectData.semester,
        theoryCredits: theoryCredits,
        practicalCredits: practicalCredits,
        termworkCredits: termworkCredits,
        totalCredits: totalCredits,
        hasPractical: practicalCredits > 0,
        courseType: subjectData.courseType,
        alternateGroup: subjectData.alternateGroup,
        theoryHours: subjectData.theoryHours,
        termworkHours: subjectData.termworkHours,
        practicalHours: subjectData.practicalHours,
        credits: subjectData.credits || totalCredits, // For backward compatibility
        isActive: true,
      });
      
      const creditsBreakdown = [];
      if (theoryCredits > 0) creditsBreakdown.push(`L:${theoryCredits}`);
      if (termworkCredits > 0) creditsBreakdown.push(`T:${termworkCredits}`);
      if (practicalCredits > 0) creditsBreakdown.push(`P:${practicalCredits}`);
      const creditsInfo = ` (${creditsBreakdown.join(' + ')} = ${totalCredits})`;
      const typeInfo = subjectData.courseType ? ` [${subjectData.courseType}]` : '';
      console.log(`   Created: ${subject.code} - ${subject.name}${typeInfo}${creditsInfo}`);
    }
    
    console.log(`✅ Department-specific subjects added for ${departmentCode}`);
  }

  async showCurrentSubjects() {
    console.log('\n📋 Current Subjects Summary:');
    
    const subjects = await Subject.findAll({
      include: [
        { model: Department, as: 'departmentInfo', attributes: ['code', 'name'] }
      ],
      order: [['year'], ['semester'], ['code']]
    });

    const byYear = {};
    subjects.forEach(subject => {
      const year = subject.year;
      if (!byYear[year]) byYear[year] = [];
      byYear[year].push(subject);
    });

    Object.keys(byYear).forEach(year => {
      console.log(`\n--- Year ${year} ---`);
      byYear[year].forEach(subject => {
        const deptCode = subject.departmentInfo ? subject.departmentInfo.code : 'N/A';
        const creditsBreakdown = [];
        if (subject.theoryCredits > 0) creditsBreakdown.push(`L:${subject.theoryCredits}`);
        if (subject.termworkCredits > 0) creditsBreakdown.push(`T:${subject.termworkCredits}`);
        if (subject.practicalCredits > 0) creditsBreakdown.push(`P:${subject.practicalCredits}`);
        const creditsInfo = creditsBreakdown.length > 0 ? ` - Credits: ${creditsBreakdown.join(' + ')} = ${subject.totalCredits}` : '';
        const semInfo = subject.semester ? `, Sem ${subject.semester}` : '';
        const typeInfo = subject.courseType ? ` [${subject.courseType}]` : '';
        const altInfo = subject.alternateGroup ? ` {${subject.alternateGroup}}` : '';
        console.log(`  ${subject.code}: ${subject.name}${typeInfo} (${deptCode}, Year ${subject.year}${semInfo})${creditsInfo}${altInfo}`);
      });
    });
  }

  async cleanup() {
    await sequelize.close();
    console.log('🔌 Database connection closed');
  }
}

// Example usage - this will be called by main functions
async function demonstrateUsage() {
  const manager = new SubjectManager();
  
  try {
    await manager.initialize();
    
    // Example: Remove existing subjects (uncomment to use)
    // await manager.removeAllExistingSubjects();
    
    // Example: Add common Year 1 subjects (user will provide real data)
    // const commonSubjects = [
    //   { name: "Engineering Mathematics I", code: "101", year: 1, semester: 1, credits: 4 },
    //   { name: "Engineering Physics", code: "102", year: 1, semester: 1, credits: 3 },
    //   // ... more subjects
    // ];
    // await manager.addCommonYear1Subjects(commonSubjects);
    
    // Example: Add department-specific subjects (user will provide real data)
    // const cseSubjects = [
    //   { name: "Data Structures", code: "CS301", year: 3, semester: 5, credits: 4 },
    //   // ... more subjects
    // ];
    // await manager.addDepartmentSpecificSubjects('CSE', cseSubjects);
    
    await manager.showCurrentSubjects();
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await manager.cleanup();
  }
}

module.exports = { SubjectManager };

// Run demo if called directly
if (require.main === module) {
  demonstrateUsage();
}
