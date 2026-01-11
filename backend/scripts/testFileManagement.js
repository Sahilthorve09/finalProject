const fs = require('fs');
const path = require('path');
const axios = require('axios');

/**
 * Test script for file management system
 * This script tests:
 * 1. File upload functionality
 * 2. Profile picture upload
 * 3. File download
 * 4. File management operations
 */

const BASE_URL = 'http://localhost:5000/api';
let authToken = '';
let testUserId = '';

// Test credentials
const testCredentials = {
  email: 'student@unispider.com',
  password: '123456'
};

// Helper function to create test image buffer
const createTestImage = () => {
  // Create a simple test image (PNG header + minimal data)
  const pngHeader = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]); // PNG signature
  const testData = Buffer.alloc(100, 0xFF); // Some test data
  return Buffer.concat([pngHeader, testData]);
};

// Helper function to create test PDF buffer
const createTestPDF = () => {
  const pdfContent = `%PDF-1.4
1 0 obj
<<
/Type /Catalog
/Pages 2 0 R
>>
endobj

2 0 obj
<<
/Type /Pages
/Kids [3 0 R]
/Count 1
>>
endobj

3 0 obj
<<
/Type /Page
/Parent 2 0 R
/Resources <<
/Font <<
/F1 4 0 R
>>
>>
/MediaBox [0 0 612 792]
/Contents 5 0 R
>>
endobj

4 0 obj
<<
/Type /Font
/Subtype /Type1
/BaseFont /Times-Roman
>>
endobj

5 0 obj
<<
/Length 44
>>
stream
BT
/F1 12 Tf
72 720 Td
(Test Document) Tj
ET
endstream
endobj

xref
0 6
0000000000 65535 f
0000000010 00000 n
0000000079 00000 n
0000000173 00000 n
0000000301 00000 n
0000000380 00000 n
trailer
<<
/Size 6
/Root 1 0 R
>>
startxref
492
%%EOF`;
  return Buffer.from(pdfContent);
};

// Test functions
const loginUser = async () => {
  try {
    console.log('🔐 Logging in user...');
    const response = await axios.post(`${BASE_URL}/auth/login`, testCredentials);
    
    if (response.data.success) {
      authToken = response.data.token;
      testUserId = response.data.user.id;
      console.log('✅ Login successful');
      return true;
    } else {
      console.log('❌ Login failed:', response.data.message);
      return false;
    }
  } catch (error) {
    console.log('❌ Login error:', error.response?.data?.message || error.message);
    return false;
  }
};

const testProfilePictureUpload = async () => {
  try {
    console.log('\n📸 Testing profile picture upload...');
    
    const FormData = require('form-data');
    const form = new FormData();
    
    // Create test image
    const testImage = createTestImage();
    form.append('profilePicture', testImage, {
      filename: 'test-profile.png',
      contentType: 'image/png'
    });

    const response = await axios.post(
      `${BASE_URL}/users/${testUserId}/profile-picture`,
      form,
      {
        headers: {
          ...form.getHeaders(),
          'Authorization': `Bearer ${authToken}`
        }
      }
    );

    if (response.data.success) {
      console.log('✅ Profile picture upload successful');
      console.log('📋 Response:', JSON.stringify(response.data.data, null, 2));
      return response.data.data.profilePicture;
    } else {
      console.log('❌ Profile picture upload failed:', response.data.message);
      return null;
    }
  } catch (error) {
    console.log('❌ Profile picture upload error:', error.response?.data?.message || error.message);
    return null;
  }
};

const testDocumentUpload = async () => {
  try {
    console.log('\n📄 Testing document upload...');
    
    const FormData = require('form-data');
    const form = new FormData();
    
    // Create test PDF
    const testPDF = createTestPDF();
    form.append('document', testPDF, {
      filename: 'test-document.pdf',
      contentType: 'application/pdf'
    });
    
    form.append('category', 'document');
    form.append('description', 'Test document for file management system');
    form.append('tags', JSON.stringify(['test', 'demo', 'pdf']));
    form.append('isPublic', 'false');

    const response = await axios.post(
      `${BASE_URL}/files/upload`,
      form,
      {
        headers: {
          ...form.getHeaders(),
          'Authorization': `Bearer ${authToken}`
        }
      }
    );

    if (response.data.success) {
      console.log('✅ Document upload successful');
      console.log('📋 Response:', JSON.stringify(response.data.data, null, 2));
      return response.data.data;
    } else {
      console.log('❌ Document upload failed:', response.data.message);
      return null;
    }
  } catch (error) {
    console.log('❌ Document upload error:', error.response?.data?.message || error.message);
    return null;
  }
};

const testGetUserProfile = async () => {
  try {
    console.log('\n👤 Testing user profile retrieval with profile picture...');
    
    const response = await axios.get(
      `${BASE_URL}/users/${testUserId}/profile`,
      {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      }
    );

    if (response.data.success) {
      console.log('✅ User profile retrieval successful');
      console.log('📋 Profile data:');
      console.log(`   Name: ${response.data.data.firstName} ${response.data.data.lastName}`);
      console.log(`   Email: ${response.data.data.email}`);
      console.log(`   User Type: ${response.data.data.userType}`);
      console.log(`   Profile Picture: ${response.data.data.profilePicture ? '✅ Set' : '❌ Not set'}`);
      
      if (response.data.data.profilePicture) {
        console.log(`   Picture URL: ${response.data.data.profilePicture.fileUrl}`);
      }
      
      return response.data.data;
    } else {
      console.log('❌ User profile retrieval failed:', response.data.message);
      return null;
    }
  } catch (error) {
    console.log('❌ User profile retrieval error:', error.response?.data?.message || error.message);
    return null;
  }
};

const testGetUserDocuments = async () => {
  try {
    console.log('\n📁 Testing user documents retrieval...');
    
    const response = await axios.get(
      `${BASE_URL}/files/user/my-documents?page=1&limit=10`,
      {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      }
    );

    if (response.data.success) {
      console.log('✅ User documents retrieval successful');
      console.log(`📋 Found ${response.data.data.documents.length} documents`);
      
      response.data.data.documents.forEach((doc, index) => {
        console.log(`   ${index + 1}. ${doc.originalName} (${doc.category})`);
        console.log(`      Size: ${doc.fileSize} bytes`);
        console.log(`      Type: ${doc.mimeType}`);
        console.log(`      Downloads: ${doc.downloadCount}`);
      });
      
      return response.data.data;
    } else {
      console.log('❌ User documents retrieval failed:', response.data.message);
      return null;
    }
  } catch (error) {
    console.log('❌ User documents retrieval error:', error.response?.data?.message || error.message);
    return null;
  }
};

const testFileDownload = async (fileId, fileName) => {
  try {
    console.log(`\n⬇️ Testing file download for ${fileName}...`);
    
    const response = await axios.get(
      `${BASE_URL}/files/download/${fileId}`,
      {
        headers: {
          'Authorization': `Bearer ${authToken}`
        },
        responseType: 'stream'
      }
    );

    if (response.status === 200) {
      console.log('✅ File download successful');
      console.log(`📋 Content-Type: ${response.headers['content-type']}`);
      console.log(`📋 Content-Disposition: ${response.headers['content-disposition']}`);
      
      // We won't save the file, just verify we can download it
      let totalBytes = 0;
      response.data.on('data', (chunk) => {
        totalBytes += chunk.length;
      });
      
      return new Promise((resolve) => {
        response.data.on('end', () => {
          console.log(`📋 Downloaded ${totalBytes} bytes`);
          resolve(true);
        });
      });
    } else {
      console.log('❌ File download failed');
      return false;
    }
  } catch (error) {
    console.log('❌ File download error:', error.response?.data?.message || error.message);
    return false;
  }
};

const testFileInfo = async (fileId) => {
  try {
    console.log(`\n📊 Testing file info retrieval for file ${fileId}...`);
    
    const response = await axios.get(
      `${BASE_URL}/files/${fileId}`,
      {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      }
    );

    if (response.data.success) {
      console.log('✅ File info retrieval successful');
      console.log('📋 File info:');
      console.log(`   Name: ${response.data.data.originalName}`);
      console.log(`   Category: ${response.data.data.category}`);
      console.log(`   Size: ${response.data.data.fileSize} bytes`);
      console.log(`   Type: ${response.data.data.mimeType}`);
      console.log(`   Downloads: ${response.data.data.downloadCount}`);
      console.log(`   Upload Date: ${response.data.data.uploadedAt}`);
      console.log(`   Public: ${response.data.data.isPublic ? 'Yes' : 'No'}`);
      
      return response.data.data;
    } else {
      console.log('❌ File info retrieval failed:', response.data.message);
      return null;
    }
  } catch (error) {
    console.log('❌ File info retrieval error:', error.response?.data?.message || error.message);
    return null;
  }
};

// Check if server is running
const checkServerHealth = async () => {
  try {
    console.log('🏥 Checking server health...');
    const response = await axios.get(`${BASE_URL.replace('/api', '')}/health`);
    
    if (response.data.status === 'OK') {
      console.log('✅ Server is healthy');
      return true;
    } else {
      console.log('❌ Server health check failed');
      return false;
    }
  } catch (error) {
    console.log('❌ Cannot connect to server. Is it running on port 5000?');
    console.log('   Error:', error.message);
    return false;
  }
};

// Run migration first
const runMigration = async () => {
  try {
    console.log('📊 Running file management migration...');
    const { addDocumentManagement } = require('./migrations/addDocumentManagement');
    await addDocumentManagement();
    console.log('✅ Migration completed successfully');
    return true;
  } catch (error) {
    console.log('❌ Migration failed:', error.message);
    console.log('   Make sure the database is running and accessible');
    return false;
  }
};

// Main test function
const runTests = async () => {
  console.log('🚀 Starting file management system tests...\n');

  // Check if server is running
  if (!(await checkServerHealth())) {
    console.log('\n❌ Cannot run tests - server is not accessible');
    console.log('   Please start the server with: npm run dev');
    return;
  }

  // Run migration
  if (!(await runMigration())) {
    console.log('\n❌ Cannot run tests - migration failed');
    return;
  }

  // Login
  if (!(await loginUser())) {
    console.log('\n❌ Cannot run tests - login failed');
    return;
  }

  let testResults = {
    profilePictureUpload: false,
    documentUpload: false,
    profileRetrieval: false,
    documentsRetrieval: false,
    fileDownload: false,
    fileInfo: false
  };

  // Test profile picture upload
  const profilePicture = await testProfilePictureUpload();
  testResults.profilePictureUpload = !!profilePicture;

  // Test document upload
  const uploadedDocument = await testDocumentUpload();
  testResults.documentUpload = !!uploadedDocument;

  // Test user profile retrieval
  const userProfile = await testGetUserProfile();
  testResults.profileRetrieval = !!userProfile;

  // Test user documents retrieval
  const userDocuments = await testGetUserDocuments();
  testResults.documentsRetrieval = !!userDocuments;

  // Test file download (if we have uploaded documents)
  if (userDocuments && userDocuments.documents.length > 0) {
    const firstDoc = userDocuments.documents[0];
    testResults.fileDownload = await testFileDownload(firstDoc.id, firstDoc.originalName);
  }

  // Test file info (if we have uploaded documents)
  if (uploadedDocument) {
    const fileInfo = await testFileInfo(uploadedDocument.id);
    testResults.fileInfo = !!fileInfo;
  }

  // Print test summary
  console.log('\n📊 TEST SUMMARY');
  console.log('================');
  console.log(`Profile Picture Upload: ${testResults.profilePictureUpload ? '✅ PASSED' : '❌ FAILED'}`);
  console.log(`Document Upload: ${testResults.documentUpload ? '✅ PASSED' : '❌ FAILED'}`);
  console.log(`Profile Retrieval: ${testResults.profileRetrieval ? '✅ PASSED' : '❌ FAILED'}`);
  console.log(`Documents Retrieval: ${testResults.documentsRetrieval ? '✅ PASSED' : '❌ FAILED'}`);
  console.log(`File Download: ${testResults.fileDownload ? '✅ PASSED' : '❌ FAILED'}`);
  console.log(`File Info: ${testResults.fileInfo ? '✅ PASSED' : '❌ FAILED'}`);

  const passedTests = Object.values(testResults).filter(result => result).length;
  const totalTests = Object.keys(testResults).length;

  console.log(`\nOverall: ${passedTests}/${totalTests} tests passed`);

  if (passedTests === totalTests) {
    console.log('🎉 All tests passed! File management system is working correctly.');
  } else {
    console.log('⚠️ Some tests failed. Please check the implementation.');
  }
};

// Run if called directly
if (require.main === module) {
  runTests()
    .then(() => {
      console.log('\n🏁 Test execution completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 Test execution failed:', error);
      process.exit(1);
    });
}

module.exports = {
  runTests,
  checkServerHealth,
  runMigration
};
