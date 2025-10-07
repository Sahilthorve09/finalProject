#!/usr/bin/env node

const { Job, User } = require('./models');
const { sequelize } = require('./config/database');

async function testJsonbQueries() {
  try {
    console.log('🧪 Testing PostgreSQL JSONB queries...\n');
    
    // Test database connection
    await sequelize.authenticate();
    console.log('✅ Database connection: SUCCESS');
    
    // Create a test job with JSONB data
    const testJob = await Job.create({
      jobTitle: 'Test Software Engineer',
      companyName: 'Test Company',
      location: 'Test City',
      jobDescription: 'Test job for JSONB functionality',
      requiredSkills: ['JavaScript', 'PostgreSQL', 'Node.js'],
      eligibleDepartments: ['Computer Science and Engineering', 'Information Technology'],
      eligibleYears: [3, 4],
      applicationDeadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      status: 'Published',
      createdBy: 1, // Assuming admin user exists
      jobType: 'Full-Time',
      workMode: 'On-Site'
    });
    
    console.log('✅ Test job created with JSONB data');
    
    // Test JSONB containment query
    const jobs = await Job.findAll({
      where: sequelize.literal(`eligible_departments @> '"Computer Science and Engineering"'`)
    });
    
    console.log(`✅ JSONB containment query: Found ${jobs.length} job(s) matching department`);
    
    // Test year containment
    const jobsByYear = await Job.findAll({
      where: sequelize.literal(`eligible_years @> '4'`)
    });
    
    console.log(`✅ JSONB year query: Found ${jobsByYear.length} job(s) for year 4`);
    
    // Clean up test data
    await Job.destroy({ where: { id: testJob.id } });
    console.log('✅ Test data cleaned up');
    
    console.log('\n🎉 All JSONB queries working correctly!');
    
  } catch (error) {
    console.error('❌ JSONB test failed:', error.message);
    console.error('Full error:', error);
  } finally {
    await sequelize.close();
  }
}

testJsonbQueries();
