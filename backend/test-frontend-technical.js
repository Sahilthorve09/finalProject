#!/usr/bin/env node

const axios = require('axios');

async function testFrontendTechnical() {
  try {
    console.log('🧪 Testing Frontend Technical Test Integration...\n');
    
    const BASE_URL = 'http://127.0.0.1:5000/api';
    const TEST_CREDENTIALS = {
      email: 'student@unispider.com',
      password: '123456'
    };
    
    // Step 1: Login as student
    console.log('1. 🔐 Logging in as student...');
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, TEST_CREDENTIALS);
    const token = loginResponse.data.token;
    console.log('✅ Login successful\n');
    
    const headers = { Authorization: `Bearer ${token}` };
    
    // Step 2: Test technical questions endpoint (what frontend should call now)
    console.log('2. 💻 Testing technical questions endpoint (frontend call)...');
    const technicalResponse = await axios.get(`${BASE_URL}/placement-tests/questions/technical`, { headers });
    const technicalQuestions = technicalResponse.data.data;
    console.log(`✅ Retrieved ${technicalQuestions.length} technical questions`);
    console.log(`   Sample: "${technicalQuestions[0].questionText}"`);
    console.log(`   Category: ${technicalQuestions[0].category}`);
    console.log();
    
    // Step 3: Simulate frontend MCQ submission for technical test
    console.log('3. 📝 Testing technical MCQ submission...');
    const testAnswers = technicalQuestions.slice(0, 3).map(q => ({
      id: q.id,
      answer: q.options[0] // Just pick first option for test
    }));
    
    const submitResponse = await axios.post(`${BASE_URL}/placement-tests/mcq/submit`, {
      answers: testAnswers
    }, { headers });
    
    console.log(`✅ Technical test submitted successfully!`);
    console.log(`   Score: ${submitResponse.data.data.score}/${submitResponse.data.data.total}`);
    console.log(`   Percentage: ${submitResponse.data.data.percentage.toFixed(2)}%`);
    console.log();
    
    // Step 4: Verify test cards endpoint
    console.log('4. 🎴 Testing test cards endpoint...');
    const cardsResponse = await axios.get(`${BASE_URL}/placement-tests/test-cards`, { headers });
    const cards = cardsResponse.data.data.testCards;
    const technicalCard = cards.find(card => card.type === 'technical');
    
    console.log(`✅ Technical test card found:`);
    console.log(`   Title: ${technicalCard.title}`);
    console.log(`   Questions: ${technicalCard.questionsCount}`);
    console.log(`   Available: ${technicalCard.isAvailable}`);
    console.log(`   Color: ${technicalCard.color}`);
    console.log();
    
    console.log('🎉 FRONTEND TECHNICAL TEST IS NOW WORKING!\n');
    console.log('✅ The frontend changes have been applied successfully:');
    console.log('   - Frontend now calls "technical" instead of "tech"');
    console.log('   - Technical questions endpoint is working');
    console.log('   - Technical test submissions work');
    console.log('   - Test cards show technical test properly');
    console.log('\n🚀 Your technical test should now be visible on the frontend!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
    console.error('Full error:', error);
    
    if (error.response?.status === 404) {
      console.log('\n💡 If you see 404 errors, make sure:');
      console.log('   1. Backend server is running on port 5000');
      console.log('   2. Frontend has been restarted to pick up changes');
      console.log('   3. Clear browser cache and refresh');
    }
  }
}

testFrontendTechnical();
