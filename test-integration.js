const axios = require('axios');

// Configuration
const config = {
  baseURL: 'http://localhost:5000/api',
  timeout: 10000,
};

// Test credentials
const testCredentials = {
  admin: { email: 'admin@unispider.com', password: '123456' },
  faculty: { email: 'faculty@unispider.com', password: '123456' },
  student: { email: 'student@unispider.com', password: '123456' }
};

let testResults = {
  passed: 0,
  failed: 0,
  details: []
};

// Helper functions
const log = (message, type = 'info') => {
  const timestamp = new Date().toISOString();
  const prefix = type === 'error' ? '❌' : type === 'success' ? '✅' : 'ℹ️';
  console.log(`${prefix} [${timestamp}] ${message}`);
};

const test = async (name, testFn) => {
  try {
    log(`Testing: ${name}`);
    await testFn();
    testResults.passed++;
    testResults.details.push({ name, status: 'PASSED' });
    log(`✅ PASSED: ${name}`, 'success');
  } catch (error) {
    testResults.failed++;
    testResults.details.push({ name, status: 'FAILED', error: error.message });
    log(`❌ FAILED: ${name} - ${error.message}`, 'error');
  }
};

// Authentication tests
const testAuthentication = async () => {
  const api = axios.create(config);
  
  await test('Admin Login', async () => {
    const response = await api.post('/auth/login', testCredentials.admin);
    if (!response.data.token || !response.data.user) {
      throw new Error('Login response missing token or user data');
    }
    if (response.data.user.userType !== 'admin') {
      throw new Error(`Expected admin user, got ${response.data.user.userType}`);
    }
  });

  await test('Faculty Login', async () => {
    const response = await api.post('/auth/login', testCredentials.faculty);
    if (!response.data.token || !response.data.user) {
      throw new Error('Login response missing token or user data');
    }
    if (response.data.user.userType !== 'faculty') {
      throw new Error(`Expected faculty user, got ${response.data.user.userType}`);
    }
  });

  await test('Student Login', async () => {
    const response = await api.post('/auth/login', testCredentials.student);
    if (!response.data.token || !response.data.user) {
      throw new Error('Login response missing token or user data');
    }
    if (response.data.user.userType !== 'student') {
      throw new Error(`Expected student user, got ${response.data.user.userType}`);
    }
  });

  await test('Invalid Login', async () => {
    try {
      await api.post('/auth/login', { email: 'invalid@test.com', password: 'wrongpassword' });
      throw new Error('Should have failed with invalid credentials');
    } catch (error) {
      if (error.response && error.response.status === 401) {
        // Expected error, test passes
        return;
      }
      throw error;
    }
  });
};

// Authorization tests
const testAuthorization = async () => {
  const api = axios.create(config);
  
  // Get admin token
  const adminLogin = await api.post('/auth/login', testCredentials.admin);
  const adminToken = adminLogin.data.token;
  
  // Get student token
  const studentLogin = await api.post('/auth/login', testCredentials.student);
  const studentToken = studentLogin.data.token;

  await test('Admin can access user stats', async () => {
    const response = await api.get('/users/stats', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    if (!response.data) {
      throw new Error('No stats data returned');
    }
  });

  await test('Student cannot access user stats', async () => {
    try {
      await api.get('/users/stats', {
        headers: { Authorization: `Bearer ${studentToken}` }
      });
      throw new Error('Student should not have access to user stats');
    } catch (error) {
      if (error.response && (error.response.status === 403 || error.response.status === 401)) {
        // Expected error, test passes
        return;
      }
      throw error;
    }
  });

  await test('Protected route without token fails', async () => {
    try {
      await api.get('/users/stats');
      throw new Error('Should require authentication');
    } catch (error) {
      if (error.response && error.response.status === 401) {
        // Expected error, test passes
        return;
      }
      throw error;
    }
  });
};

// API endpoint tests
const testEndpoints = async () => {
  const api = axios.create(config);
  
  // Get admin token for protected endpoints
  const adminLogin = await api.post('/auth/login', testCredentials.admin);
  const adminToken = adminLogin.data.token;
  const headers = { Authorization: `Bearer ${adminToken}` };

  await test('Health check endpoint', async () => {
    const response = await axios.get('http://localhost:5000/health');
    if (response.data.status !== 'OK') {
      throw new Error('Health check failed');
    }
  });

  await test('API info endpoint', async () => {
    const response = await api.get('/');
    if (!response.data.message || !response.data.endpoints) {
      throw new Error('API info endpoint missing data');
    }
  });

  await test('Dashboard endpoint', async () => {
    const response = await api.get('/dashboard', { headers });
    // Should not throw error
  });

  await test('Notifications endpoint', async () => {
    const response = await api.get('/notifications', { headers });
    // Should return array or object with notifications
    if (!response.data) {
      throw new Error('No notifications data returned');
    }
  });

  await test('Universities endpoint', async () => {
    const response = await api.get('/universities', { headers });
    // Should return array of universities
  });

  await test('Courses endpoint', async () => {
    const response = await api.get('/courses', { headers });
    // Should return courses data
  });
};

// Database connectivity test
const testDatabaseConnectivity = async () => {
  const api = axios.create(config);
  
  await test('Database connection via user creation', async () => {
    try {
      // Try to register a test user (this will fail if DB is not connected)
      await api.post('/auth/register', {
        email: `test-${Date.now()}@test.com`,
        password: 'testpassword123',
        universityCode: 'STU001',
        firstName: 'Test',
        lastName: 'User'
      });
    } catch (error) {
      // If it's a validation error or duplicate user, DB is connected
      if (error.response && (error.response.status === 400 || error.response.status === 409)) {
        return; // Test passes
      }
      throw error;
    }
  });
};

// Performance tests
const testPerformance = async () => {
  const api = axios.create(config);
  
  await test('Response time under 5 seconds', async () => {
    const start = Date.now();
    await axios.get('http://localhost:5000/health');
    const duration = Date.now() - start;
    
    if (duration > 5000) {
      throw new Error(`Response time too slow: ${duration}ms`);
    }
  });

  await test('Concurrent requests handling', async () => {
    const requests = Array(5).fill().map(() => axios.get('http://localhost:5000/health'));
    const results = await Promise.allSettled(requests);
    
    const failed = results.filter(r => r.status === 'rejected');
    if (failed.length > 0) {
      throw new Error(`${failed.length} concurrent requests failed`);
    }
  });
};

// Main test runner
const runTests = async () => {
  console.log('🚀 Starting UniSpider Integration Tests\n');
  
  log('Testing backend server connectivity...', 'info');
  
  try {
    // Test basic connectivity first
    const api = axios.create(config);
    await axios.get('http://localhost:5000/health');
    log('✅ Backend server is running', 'success');
  } catch (error) {
    log('❌ Cannot connect to backend server. Please ensure it\'s running on http://localhost:5000', 'error');
    log('Run: cd backend && npm run dev', 'error');
    process.exit(1);
  }

  // Run test suites
  await testAuthentication();
  await testAuthorization();
  await testEndpoints();
  await testDatabaseConnectivity();
  await testPerformance();

  // Print results
  console.log('\n📊 Test Results Summary');
  console.log('========================');
  console.log(`✅ Passed: ${testResults.passed}`);
  console.log(`❌ Failed: ${testResults.failed}`);
  console.log(`📈 Success Rate: ${Math.round((testResults.passed / (testResults.passed + testResults.failed)) * 100)}%`);

  if (testResults.failed > 0) {
    console.log('\n💥 Failed Tests:');
    testResults.details
      .filter(t => t.status === 'FAILED')
      .forEach(test => {
        console.log(`   • ${test.name}: ${test.error}`);
      });
    
    console.log('\n🔧 Troubleshooting:');
    console.log('   1. Ensure backend server is running: cd backend && npm run dev');
    console.log('   2. Check database connection in backend/.env');
    console.log('   3. Verify demo users exist in database');
    console.log('   4. Check backend logs for errors');
  } else {
    console.log('\n🎉 All tests passed! Your UniSpider system is working correctly.');
    console.log('\n🚀 Next steps:');
    console.log('   1. Start frontend: cd frontend && npm run dev');
    console.log('   2. Open browser to: http://localhost:5173');
    console.log('   3. Login with demo credentials:');
    console.log('      • Admin: admin@unispider.com / 123456');
    console.log('      • Faculty: faculty@unispider.com / 123456');
    console.log('      • Student: student@unispider.com / 123456');
  }

  process.exit(testResults.failed > 0 ? 1 : 0);
};

// Handle errors
process.on('unhandledRejection', (error) => {
  log(`Unhandled error: ${error.message}`, 'error');
  process.exit(1);
});

// Run tests
runTests().catch((error) => {
  log(`Test runner failed: ${error.message}`, 'error');
  process.exit(1);
});