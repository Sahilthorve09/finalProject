#!/usr/bin/env node

const { facultyAuthSequelize, testFacultyAuthConnection, syncFacultyAuthDatabase } = require('../config/facultyAuthDatabase');
const FacultyAuth = require('../models/FacultyAuth');
const { User } = require('../models');
const { sequelize } = require('../config/database');
const bcrypt = require('bcryptjs');

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

const log = (message, color = colors.reset) => {
  console.log(`${color}${message}${colors.reset}`);
};

const createFacultyAuthDatabase = async () => {
  try {
    log('\n🚀 Starting Faculty Authentication Database Setup...', colors.bright + colors.blue);
    
    // Test connection to main database
    log('\n📡 Testing main database connection...', colors.cyan);
    await sequelize.authenticate();
    log('✅ Main database connection successful', colors.green);
    
    // Test connection to faculty auth database
    log('\n📡 Testing faculty authentication database connection...', colors.cyan);
    await testFacultyAuthConnection();
    
    // Sync faculty authentication database
    log('\n🔄 Syncing faculty authentication database schema...', colors.cyan);
    await syncFacultyAuthDatabase();
    
    // Migrate existing faculty data
    log('\n📊 Migrating existing faculty data to authentication database...', colors.cyan);
    await migrateFacultyData();
    
    log('\n✅ Faculty Authentication Database setup completed successfully!', colors.bright + colors.green);
    log('\nDatabase Features:', colors.bright);
    log('• Secure faculty authentication with enhanced security', colors.green);
    log('• Account lockout protection (5 failed attempts = 30 min lockout)', colors.green);
    log('• Login history and audit logging', colors.green);
    log('• Session management with refresh tokens', colors.green);
    log('• Password change tracking', colors.green);
    log('• Two-factor authentication ready', colors.green);
    
  } catch (error) {
    log(`\n❌ Error setting up faculty authentication database: ${error.message}`, colors.red);
    console.error('Full error:', error);
    process.exit(1);
  }
};

const migrateFacultyData = async () => {
  try {
    // Get all existing faculty from main database
    const existingFaculty = await User.findAll({
      where: {
        userType: 'faculty'
      },
      attributes: [
        'id', 'email', 'password', 'employeeId', 'facultyRole',
        'universityId', 'departmentId', 'tempPassword', 'mustChangePassword',
        'assignedDepartments', 'canManageFaculty', 'isActive'
      ]
    });

    log(`\n📋 Found ${existingFaculty.length} existing faculty members to migrate`, colors.yellow);

    if (existingFaculty.length === 0) {
      log('No faculty members found to migrate', colors.yellow);
      return;
    }

    let migratedCount = 0;
    let skippedCount = 0;

    for (const faculty of existingFaculty) {
      try {
        // Check if faculty already exists in auth database
        const existingAuth = await FacultyAuth.findOne({
          where: { facultyId: faculty.id }
        });

        if (existingAuth) {
          log(`⏭️  Skipping faculty ID ${faculty.id} (${faculty.email}) - already exists in auth DB`, colors.yellow);
          skippedCount++;
          continue;
        }

        // Create faculty auth record
        const facultyAuthData = {
          facultyId: faculty.id,
          email: faculty.email,
          employeeId: faculty.employeeId,
          password: faculty.password, // Password is already hashed in main DB
          tempPassword: faculty.tempPassword,
          mustChangePassword: faculty.mustChangePassword || false,
          facultyRole: faculty.facultyRole,
          universityId: faculty.universityId,
          departmentId: faculty.departmentId,
          isActive: faculty.isActive,
          assignedDepartments: faculty.assignedDepartments,
          canManageFaculty: faculty.canManageFaculty || false,
          permissions: {
            canCreateFaculty: faculty.canManageFaculty || false,
            canManageStudents: true,
            canViewReports: faculty.facultyRole === 'principal' || faculty.facultyRole === 'hod',
            canManageCourses: faculty.facultyRole !== 'faculty'
          },
          failedLoginAttempts: 0,
          maxFailedAttempts: 5,
          lockoutDurationMinutes: 30,
          passwordChangedAt: new Date()
        };

        await FacultyAuth.create(facultyAuthData);
        log(`✅ Migrated faculty ID ${faculty.id} (${faculty.email})`, colors.green);
        migratedCount++;

      } catch (error) {
        log(`❌ Failed to migrate faculty ID ${faculty.id} (${faculty.email}): ${error.message}`, colors.red);
      }
    }

    log(`\n📊 Migration Summary:`, colors.bright);
    log(`✅ Successfully migrated: ${migratedCount} faculty members`, colors.green);
    log(`⏭️  Skipped (already exists): ${skippedCount} faculty members`, colors.yellow);
    log(`❌ Failed: ${existingFaculty.length - migratedCount - skippedCount} faculty members`, colors.red);

  } catch (error) {
    log(`❌ Error during faculty data migration: ${error.message}`, colors.red);
    throw error;
  }
};

const showDatabaseInfo = async () => {
  try {
    log('\n📊 Faculty Authentication Database Information:', colors.bright + colors.blue);
    
    const totalFaculty = await FacultyAuth.count();
    const activeFaculty = await FacultyAuth.count({ where: { isActive: true } });
    const lockedAccounts = await FacultyAuth.count({ where: { isLocked: true } });
    const mustChangePassword = await FacultyAuth.count({ where: { mustChangePassword: true } });
    
    const roleBreakdown = await Promise.all([
      FacultyAuth.count({ where: { facultyRole: 'principal', isActive: true } }),
      FacultyAuth.count({ where: { facultyRole: 'hod', isActive: true } }),
      FacultyAuth.count({ where: { facultyRole: 'faculty', isActive: true } })
    ]);

    log(`\nTotal Faculty in Auth DB: ${totalFaculty}`, colors.cyan);
    log(`Active Faculty: ${activeFaculty}`, colors.green);
    log(`Locked Accounts: ${lockedAccounts}`, colors.red);
    log(`Must Change Password: ${mustChangePassword}`, colors.yellow);
    log(`\nRole Breakdown:`, colors.bright);
    log(`  Principals: ${roleBreakdown[0]}`, colors.cyan);
    log(`  HODs: ${roleBreakdown[1]}`, colors.cyan);
    log(`  Faculty: ${roleBreakdown[2]}`, colors.cyan);

  } catch (error) {
    log(`❌ Error getting database info: ${error.message}`, colors.red);
  }
};

const main = async () => {
  try {
    await createFacultyAuthDatabase();
    await showDatabaseInfo();
    
    log('\n🎉 Setup completed successfully!', colors.bright + colors.green);
    log('\nNext steps:', colors.bright);
    log('1. Update your routes to use the new facultyAuthController for authentication', colors.cyan);
    log('2. Test faculty login with the enhanced security features', colors.cyan);
    log('3. Configure rate limiting and additional security middleware if needed', colors.cyan);
    
    process.exit(0);
    
  } catch (error) {
    log(`\n❌ Setup failed: ${error.message}`, colors.red);
    console.error('Full error:', error);
    process.exit(1);
  } finally {
    // Close database connections
    try {
      await facultyAuthSequelize.close();
      await sequelize.close();
    } catch (error) {
      console.error('Error closing database connections:', error);
    }
  }
};

// Handle process termination
process.on('SIGINT', async () => {
  log('\n⚠️  Process interrupted, cleaning up...', colors.yellow);
  try {
    await facultyAuthSequelize.close();
    await sequelize.close();
  } catch (error) {
    // Ignore cleanup errors
  }
  process.exit(0);
});

// Run the script
if (require.main === module) {
  main();
}

module.exports = {
  createFacultyAuthDatabase,
  migrateFacultyData,
  showDatabaseInfo
};