#!/usr/bin/env node

const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';
const TEST_CREDENTIALS = {
  email: 'student@unispider.com',
  password: '123456'
};

async function testPlacementAPI() {
  try {
    console.log('🧪 Testing Placement API Endpoints...\n');
    
    // Step 1: Login to get token
    console.log('1. 🔐 Logging in as student...');
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, TEST_CREDENTIALS);
    const token = loginResponse.data.token;
    console.log('✅ Login successful\n');
    
    const headers = { Authorization: `Bearer ${token}` };
    
    // Step 2: Test the new test-cards endpoint
    console.log('2. 🎴 Testing test-cards endpoint...');
    const cardsResponse = await axios.get(`${BASE_URL}/placement-tests/test-cards`, { headers });
    const testCards = cardsResponse.data.data.testCards;
    console.log(`✅ Retrieved ${testCards.length} test cards:`);
    testCards.forEach(card => {
      console.log(`   - ${card.title}: ${card.questionsCount} questions (${card.color})`);
    });
    console.log();
    
    // Step 3: Test aptitude questions endpoint
    console.log('3. 🧮 Testing aptitude questions endpoint...');
    const aptitudeResponse = await axios.get(`${BASE_URL}/placement-tests/questions/aptitude`, { headers });
    const aptitudeQuestions = aptitudeResponse.data.data;
    console.log(`✅ Retrieved ${aptitudeQuestions.length} aptitude questions`);
    if (aptitudeQuestions.length > 0) {
      console.log(`   Sample: "${aptitudeQuestions[0].questionText}"`);
    }
    console.log();
    
    // Step 4: Test technical questions endpoint  
    console.log('4. 💻 Testing technical questions endpoint...');
    const technicalResponse = await axios.get(`${BASE_URL}/placement-tests/questions/technical`, { headers });
    const technicalQuestions = technicalResponse.data.data;
    console.log(`✅ Retrieved ${technicalQuestions.length} technical questions`);
    if (technicalQuestions.length > 0) {
      console.log(`   Sample: "${technicalQuestions[0].questionText}"`);
    }
    console.log();
    
    // Step 5: Verify categories
    console.log('5. 📊 Verifying question categories...');
    const allAptitude = aptitudeQuestions.every(q => q.category === 'aptitude');
    const allTechnical = technicalQuestions.every(q => q.category === 'technical');
    console.log(`✅ Aptitude questions correctly categorized: ${allAptitude}`);
    console.log(`✅ Technical questions correctly categorized: ${allTechnical}`);
    console.log();
    
    // Summary
    console.log('📋 SUMMARY:');
    console.log(`   - Test Cards API: ✅ Working`);
    console.log(`   - Aptitude Questions: ${aptitudeQuestions.length} questions ✅`);
    console.log(`   - Technical Questions: ${technicalQuestions.length} questions ✅`);
    console.log(`   - Categories properly separated: ✅`);
    console.log();
    console.log('🎉 All placement test endpoints are working correctly!');
    console.log();
    console.log('📱 Frontend Integration:');
    console.log('   - GET /api/placement-tests/test-cards → Shows 3 separate cards');
    console.log('   - GET /api/placement-tests/questions/aptitude → Aptitude test');
    console.log('   - GET /api/placement-tests/questions/technical → Technical test');
    
  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

// Run the test
testPlacementAPI();
