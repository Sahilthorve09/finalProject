#!/usr/bin/env node
/**
 * Setup script for the Backlog System
 * 
 * This script will:
 * 1. Run the backlog system migration
 * 2. Seed exam policies
 * 3. Verify the setup
 * 4. Display usage examples
 */

const { Sequelize } = require('sequelize');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

// Import migration and seeder
const migration = require('../migrations/add-backlog-system');
const seeder = require('../seeders/exam-policies');

// Import models for verification
const { 
  sequelize, 
  ExamPolicy, 
  Backlog, 
  StudentYearStatus, 
  ExamResult, 
  Subject, 
  User 
} = require('../models');

async function setupBacklogSystem() {
  console.log('🚀 Starting Backlog System Setup...\n');

  try {
    // Test database connection
    console.log('📡 Testing database connection...');
    await sequelize.authenticate();
    console.log('✅ Database connection established successfully\n');

    // Create QueryInterface for migrations/seeders
    const queryInterface = sequelize.getQueryInterface();

    // Step 1: Run Migration
    console.log('📦 Running backlog system migration...');
    await migration.up(queryInterface, Sequelize);
    console.log('✅ Migration completed successfully\n');

    // Step 2: Run Seeder
    console.log('🌱 Running exam policies seeder...');
    await seeder.up(queryInterface, Sequelize);
    console.log('✅ Seeder completed successfully\n');

    // Step 3: Verify Setup
    console.log('🔍 Verifying backlog system setup...');
    await verifySetup();

    // Step 4: Display Usage Examples
    displayUsageExamples();

    console.log('🎉 Backlog System setup completed successfully!');

  } catch (error) {
    console.error('❌ Error during backlog system setup:', error);
    process.exit(1);
  }
}

async function verifySetup() {
  try {
    // Check if tables exist and have data
    const [policyCount, backlogCount, yearStatusCount] = await Promise.all([
      ExamPolicy.count(),
      Backlog.count(), 
      StudentYearStatus.count()
    ]);

    console.log(`   📊 ExamPolicies: ${policyCount} records`);
    console.log(`   📊 Backlogs: ${backlogCount} records`);
    console.log(`   📊 StudentYearStatuses: ${yearStatusCount} records`);

    // Verify ExamResult has new columns
    const examResultsWithComponents = await ExamResult.findAll({
      attributes: ['id', 'theoryMarks', 'practicalMarks', 'termworkMarks'],
      limit: 1,
      raw: true
    });

    if (examResultsWithComponents.length > 0) {
      const result = examResultsWithComponents[0];
      const hasNewColumns = 'theoryMarks' in result && 'practicalMarks' in result;
      console.log(`   📊 ExamResult component fields: ${hasNewColumns ? '✅ Added' : '❌ Missing'}`);
    }

    // Check active policies
    const activePolicies = await ExamPolicy.findAll({
      where: { isActive: true },
      attributes: ['id', 'name', 'universityId', 'departmentId'],
      raw: true
    });

    console.log(`   📊 Active Policies: ${activePolicies.length}`);
    activePolicies.forEach(policy => {
      const scope = policy.universityId ? 
        (policy.departmentId ? 'Department-specific' : 'University-specific') : 
        'Global';
      console.log(`      • ${policy.name} (${scope})`);
    });

    // Test subject credit methods if Subject model has them
    const subjects = await Subject.findAll({ limit: 1 });
    if (subjects.length > 0) {
      const subject = subjects[0];
      if (typeof subject.getComponentCredits === 'function') {
        const credits = subject.getComponentCredits();
        console.log(`   📊 Subject credit methods: ✅ Available`);
        console.log(`      • Sample credits: Theory=${credits.theory}, Practical=${credits.practical}, Termwork=${credits.termwork}`);
      } else {
        console.log(`   📊 Subject credit methods: ❌ Missing`);
      }
    }

    console.log('✅ System verification completed\n');

  } catch (error) {
    console.error('❌ Error during verification:', error);
    throw error;
  }
}

function displayUsageExamples() {
  console.log('📚 Usage Examples:\n');

  console.log('1. 🎯 Get exam eligibility for a student:');
  console.log('   GET /api/backlogs/eligibility/:studentId/:semester\n');

  console.log('2. 📝 Process exam result:');
  console.log('   POST /api/backlogs/process-result');
  console.log('   Body: {');
  console.log('     "resultData": { "studentId": 1, "subjectId": 2, "examResultId": 3 },');
  console.log('     "currentSemester": 4');
  console.log('   }\n');

  console.log('3. 📊 Get student backlog summary:');
  console.log('   GET /api/backlogs/student/:studentId/summary\n');

  console.log('4. 🎓 Evaluate year status:');
  console.log('   POST /api/backlogs/evaluate-year');
  console.log('   Body: {');
  console.log('     "studentId": 1,');
  console.log('     "academicYear": 2,');
  console.log('     "currentSemester": 4');
  console.log('   }\n');

  console.log('5. 💰 Get exam form data:');
  console.log('   GET /api/backlogs/form-data/:studentId/:semester\n');

  console.log('6. 📈 Get backlog statistics:');
  console.log('   GET /api/backlogs/statistics?departmentId=1\n');

  console.log('7. 🔧 Health check:');
  console.log('   GET /api/backlogs/health\n');

  console.log('📖 API Documentation:');
  console.log('   All endpoints are documented in routes/backlogs.js');
  console.log('   Base URL: /api/backlogs');
  console.log('   Authentication required for all endpoints\n');

  console.log('🔐 Required Permissions:');
  console.log('   • Students: Can view their own data');
  console.log('   • Faculty: Can process results, view student data');  
  console.log('   • Admin: Full access to all endpoints\n');
}

async function rollbackSetup() {
  console.log('🔄 Rolling back backlog system setup...\n');

  try {
    const queryInterface = sequelize.getQueryInterface();

    console.log('🌱 Rolling back seeder...');
    await seeder.down(queryInterface, Sequelize);
    
    console.log('📦 Rolling back migration...');
    await migration.down(queryInterface, Sequelize);

    console.log('✅ Rollback completed successfully');

  } catch (error) {
    console.error('❌ Error during rollback:', error);
    throw error;
  }
}

// CLI handling
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  switch (command) {
    case 'setup':
    case undefined:
      await setupBacklogSystem();
      break;
      
    case 'rollback':
      await rollbackSetup();
      break;
      
    case 'verify':
      console.log('🔍 Verifying backlog system...\n');
      await sequelize.authenticate();
      await verifySetup();
      break;
      
    case 'help':
    default:
      console.log('📖 Backlog System Setup Script\n');
      console.log('Usage:');
      console.log('  node scripts/setup-backlog-system.js [command]\n');
      console.log('Commands:');
      console.log('  setup (default)  - Run migration and seeder');
      console.log('  rollback         - Rollback changes');
      console.log('  verify           - Verify system setup');
      console.log('  help             - Show this help\n');
      break;
  }

  // Close database connection
  await sequelize.close();
}

// Handle script execution
if (require.main === module) {
  main().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

module.exports = {
  setupBacklogSystem,
  rollbackSetup,
  verifySetup
};
