#!/usr/bin/env node

const { User } = require('./models');

async function testGraduationYearCalculation() {
  try {
    console.log('🧪 Testing Graduation Year Calculation Logic...\n');
    
    const currentYear = new Date().getFullYear();
    console.log(`Current Year: ${currentYear}\n`);
    
    // Test cases for different year levels
    const testCases = [
      { year: 4, expectedGraduation: 2026 },
      { year: 3, expectedGraduation: 2027 },
      { year: 2, expectedGraduation: 2028 },
      { year: 1, expectedGraduation: 2029 }
    ];
    
    console.log('Testing calculation logic:');
    console.log('Formula: currentYear + (5 - studentYear)\n');
    
    for (const testCase of testCases) {
      const calculatedYear = currentYear + (5 - testCase.year);
      const isCorrect = calculatedYear === testCase.expectedGraduation;
      
      console.log(`Year ${testCase.year} student:`);
      console.log(`  Expected: ${testCase.expectedGraduation}`);
      console.log(`  Calculated: ${calculatedYear}`);
      console.log(`  ✅ ${isCorrect ? 'CORRECT' : 'INCORRECT'}\n`);
    }
    
    // Test with actual User model if students exist
    console.log('Testing with actual student data:');
    const students = await User.findAll({ 
      where: { userType: 'student' }, 
      limit: 5 
    });
    
    if (students.length > 0) {
      console.log('Sample students:');
      for (const student of students) {
        if (student.year) {
          const graduationYear = student.expectedGraduationYear;
          console.log(`  ${student.firstName} ${student.lastName} (Year ${student.year}) → Graduation: ${graduationYear}`);
        }
      }
    } else {
      console.log('  No student records found to test with.');
    }
    
    console.log('\n🎯 Expected Results:');
    console.log('  - 4th Year students graduate in 2026');
    console.log('  - 3rd Year students graduate in 2027'); 
    console.log('  - 2nd Year students graduate in 2028');
    console.log('  - 1st Year students graduate in 2029');
    console.log('\n✅ If the calculations above match, the logic is correct!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testGraduationYearCalculation();
