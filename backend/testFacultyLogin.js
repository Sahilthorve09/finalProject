#!/usr/bin/env node

/**
 * Test script to verify faculty login functionality
 * This script tests the new faculty authentication system
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:5000';
const API_URL = `${BASE_URL}/api`;

// Test data from migrated faculty
const TEST_FACULTY = [
  {
    email: 'faculty@unispider.com',
    employeeId: 'FAC-24-001',
    password: '123456'
  },
  {
    email: 'sahilthorve09@gmail.com',
    employeeId: 'CSE-25-001',
    password: '123456' // Assuming default password
  },
  {
    email: 'sahilthorve@gmail.com',
    employeeId: 'CSE-25-002',
    password: '123456' // Assuming default password
  }
];

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

const log = (message, color = colors.reset) => {
  console.log(`${color}${message}${colors.reset}`);
};

const testHealthCheck = async () => {
  try {
    log('\n🏥 Testing server health check...', colors.cyan);
    const response = await axios.get(`${BASE_URL}/health`);
    
    if (response.status === 200) {
      log('✅ Server health check passed', colors.green);
      log(`   Status: ${response.data.status}`, colors.cyan);
      log(`   Timestamp: ${response.data.timestamp}`, colors.cyan);
      return true;
    }
  } catch (error) {
    log(`❌ Health check failed: ${error.message}`, colors.red);
    return false;
  }
};

const testFacultyLoginWithEmail = async (faculty) => {
  try {
    log(`\n👨‍🏫 Testing faculty login with email: ${faculty.email}`, colors.cyan);
    
    const response = await axios.post(`${API_URL}/faculty-auth/login`, {
      email: faculty.email,
      password: faculty.password
    });
    
    if (response.status === 200) {
      const { faculty: facultyData, accessToken, refreshToken, mustChangePassword } = response.data;
      
      log('✅ Faculty login successful', colors.green);
      log(`   Faculty ID: ${facultyData.facultyId}`, colors.cyan);
      log(`   Email: ${facultyData.email}`, colors.cyan);
      log(`   Employee ID: ${facultyData.employeeId}`, colors.cyan);
      log(`   Role: ${facultyData.facultyRole}`, colors.cyan);
      log(`   Must Change Password: ${mustChangePassword}`, colors.cyan);
      log(`   Token Length: ${accessToken.length} chars`, colors.cyan);
      
      return { success: true, token: accessToken, facultyData };
    }
  } catch (error) {
    if (error.response) {
      log(`❌ Login failed: ${error.response.data.error}`, colors.red);
      log(`   Code: ${error.response.data.code}`, colors.yellow);
      if (error.response.data.attemptsRemaining !== undefined) {
        log(`   Attempts remaining: ${error.response.data.attemptsRemaining}`, colors.yellow);
      }
    } else {
      log(`❌ Login failed: ${error.message}`, colors.red);
    }
    return { success: false };
  }
};

const testFacultyLoginWithEmployeeId = async (faculty) => {
  try {
    log(`\n🆔 Testing faculty login with employee ID: ${faculty.employeeId}`, colors.cyan);
    
    const response = await axios.post(`${API_URL}/faculty-auth/login`, {
      employeeId: faculty.employeeId,
      password: faculty.password
    });
    
    if (response.status === 200) {
      const { faculty: facultyData, accessToken } = response.data;
      
      log('✅ Employee ID login successful', colors.green);
      log(`   Faculty ID: ${facultyData.facultyId}`, colors.cyan);
      log(`   Employee ID: ${facultyData.employeeId}`, colors.cyan);
      log(`   Role: ${facultyData.facultyRole}`, colors.cyan);
      
      return { success: true, token: accessToken, facultyData };
    }
  } catch (error) {
    if (error.response) {
      log(`❌ Employee ID login failed: ${error.response.data.error}`, colors.red);
    } else {
      log(`❌ Employee ID login failed: ${error.message}`, colors.red);
    }
    return { success: false };
  }
};

const testFacultyProfile = async (token) => {
  try {
    log('\n👤 Testing faculty profile retrieval...', colors.cyan);
    
    const response = await axios.get(`${API_URL}/faculty-auth/profile`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    if (response.status === 200) {
      const profile = response.data.faculty;
      log('✅ Profile retrieval successful', colors.green);
      log(`   Profile data fields: ${Object.keys(profile).length}`, colors.cyan);
      return { success: true };
    }
  } catch (error) {
    if (error.response) {
      log(`❌ Profile retrieval failed: ${error.response.data.error}`, colors.red);
    } else {
      log(`❌ Profile retrieval failed: ${error.message}`, colors.red);
    }
    return { success: false };
  }
};

const testInvalidLogin = async () => {
  try {
    log('\n🚫 Testing invalid login (wrong password)...', colors.cyan);
    
    const response = await axios.post(`${API_URL}/faculty-auth/login`, {
      email: 'faculty@unispider.com',
      password: 'wrongpassword'
    });
  } catch (error) {
    if (error.response && error.response.status === 401) {
      log('✅ Invalid login correctly rejected', colors.green);
      log(`   Error: ${error.response.data.error}`, colors.cyan);
      return { success: true };
    } else {
      log(`❌ Unexpected error: ${error.message}`, colors.red);
      return { success: false };
    }
  }
};

const runAllTests = async () => {
  log('🧪 Faculty Authentication System Test Suite', colors.bright + colors.blue);
  log('='.repeat(50), colors.blue);
  
  let passed = 0;
  let total = 0;
  
  // Test 1: Health check
  total++;
  if (await testHealthCheck()) {
    passed++;
  }
  
  // Test 2-4: Faculty logins with email
  for (const faculty of TEST_FACULTY) {
    total++;
    const result = await testFacultyLoginWithEmail(faculty);
    if (result.success) {
      passed++;
      
      // Test profile retrieval for successful logins
      total++;
      if (await testFacultyProfile(result.token)) {
        passed++;
      }
      
      // Test employee ID login
      total++;
      if (await testFacultyLoginWithEmployeeId(faculty)) {
        passed++;
      }
      
      break; // Only test one successful login thoroughly
    }
  }
  
  // Test invalid login
  total++;
  if (await testInvalidLogin()) {
    passed++;
  }
  
  // Summary
  log('\n📊 Test Results Summary', colors.bright + colors.blue);
  log('='.repeat(30), colors.blue);
  log(`Total Tests: ${total}`, colors.cyan);
  log(`Passed: ${passed}`, colors.green);
  log(`Failed: ${total - passed}`, colors.red);
  log(`Success Rate: ${((passed / total) * 100).toFixed(1)}%`, colors.cyan);
  
  if (passed === total) {
    log('\n🎉 All tests passed! Faculty authentication is working correctly.', colors.bright + colors.green);
  } else {
    log('\n⚠️  Some tests failed. Please check the results above.', colors.bright + colors.yellow);
  }
  
  process.exit(passed === total ? 0 : 1);
};

// Run the tests
runAllTests().catch(error => {
  log(`\n💥 Test suite crashed: ${error.message}`, colors.red);
  console.error(error);
  process.exit(1);
});