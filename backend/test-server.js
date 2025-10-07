#!/usr/bin/env node

const { User } = require('./models');
const { sequelize } = require('./config/database');

async function testDatabaseConnection() {
  try {
    console.log('🔍 Testing database connection and demo credentials...\n');
    
    // Test database connection
    await sequelize.authenticate();
    console.log('✅ Database connection: SUCCESS');
    
    // Test if demo users were created
    const adminUser = await User.findOne({ where: { email: 'admin@unispider.com' } });
    const facultyUser = await User.findOne({ where: { email: 'faculty@unispider.com' } });
    const studentUser = await User.findOne({ where: { email: 'student@unispider.com' } });
    
    console.log(`✅ Admin user: ${adminUser ? 'EXISTS' : 'MISSING'}`);
    console.log(`✅ Faculty user: ${facultyUser ? 'EXISTS' : 'MISSING'}`);
    console.log(`✅ Student user: ${studentUser ? 'EXISTS' : 'MISSING'}`);
    
    if (adminUser && facultyUser && studentUser) {
      console.log('\n🎉 DATABASE SETUP COMPLETE!');
      console.log('\n📝 Demo Credentials:');
      console.log('   👑 Admin: admin@unispider.com / 123456');
      console.log('   🎓 Principal: principal@unispider.com / 123456');
      console.log('   👨‍🏫 Faculty: faculty@unispider.com / 123456');
      console.log('   👨‍🎓 Student: student@unispider.com / 123456');
      console.log('\n🚀 You can now run: npm start');
    } else {
      console.log('\n⚠️  Some demo users are missing. Run: npm start');
    }
    
  } catch (error) {
    console.error('❌ Database test failed:', error.message);
  } finally {
    await sequelize.close();
  }
}

testDatabaseConnection();
