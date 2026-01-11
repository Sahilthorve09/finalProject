#!/usr/bin/env node
/**
 * Fix script for faculty_role enum type SQL issue
 * This resolves the malformed SQL error in the User model
 */

const { sequelize } = require('../models');

async function fixFacultyRoleEnum() {
  console.log('🔧 Fixing faculty_role enum type issue...\n');

  const transaction = await sequelize.transaction();
  
  try {
    // Check if the enum type exists
    console.log('1. Checking existing enum type...');
    const [enumExists] = await sequelize.query(`
      SELECT EXISTS (
        SELECT 1 FROM pg_type 
        WHERE typname = 'enum_users_faculty_role'
      ) as exists
    `, { transaction });

    if (enumExists[0].exists) {
      console.log('   ✅ enum_users_faculty_role exists');
      
      // Check if the column exists
      const [columnExists] = await sequelize.query(`
        SELECT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'users' 
          AND column_name = 'faculty_role'
        ) as exists
      `, { transaction });

      if (columnExists[0].exists) {
        console.log('   ✅ faculty_role column exists');
        
        // Check current column type
        const [columnInfo] = await sequelize.query(`
          SELECT data_type, udt_name 
          FROM information_schema.columns 
          WHERE table_name = 'users' 
          AND column_name = 'faculty_role'
        `, { transaction });

        console.log(`   📊 Current column type: ${columnInfo[0].data_type} (${columnInfo[0].udt_name})`);

        if (columnInfo[0].udt_name !== 'enum_users_faculty_role') {
          console.log('2. Converting column to use correct enum type...');
          
          // First, set column to allow nulls and remove default
          await sequelize.query(`
            ALTER TABLE users 
            ALTER COLUMN faculty_role DROP NOT NULL,
            ALTER COLUMN faculty_role DROP DEFAULT
          `, { transaction });

          // Then convert to enum type
          await sequelize.query(`
            ALTER TABLE users 
            ALTER COLUMN faculty_role TYPE enum_users_faculty_role 
            USING (faculty_role::enum_users_faculty_role)
          `, { transaction });

          console.log('   ✅ Column converted successfully');
        } else {
          console.log('   ✅ Column already uses correct enum type');
        }
      } else {
        console.log('2. Adding faculty_role column...');
        await sequelize.query(`
          ALTER TABLE users 
          ADD COLUMN faculty_role enum_users_faculty_role
        `, { transaction });
        console.log('   ✅ Column added successfully');
      }
    } else {
      console.log('2. Creating enum type and column...');
      
      // Create the enum type
      await sequelize.query(`
        CREATE TYPE enum_users_faculty_role AS ENUM('principal', 'hod', 'faculty')
      `, { transaction });
      console.log('   ✅ Enum type created');

      // Add the column
      await sequelize.query(`
        ALTER TABLE users 
        ADD COLUMN faculty_role enum_users_faculty_role
      `, { transaction });
      console.log('   ✅ Column added');
    }

    // Add comment to the column
    await sequelize.query(`
      COMMENT ON COLUMN users.faculty_role IS 'Faculty hierarchy - principal, hod, or faculty'
    `, { transaction });

    await transaction.commit();
    
    console.log('\n🎉 Faculty role enum fix completed successfully!');
    console.log('\n📚 Next steps:');
    console.log('1. Try starting your server again');
    console.log('2. The backlog system should work properly now');

  } catch (error) {
    await transaction.rollback();
    console.error('\n❌ Error during fix:', error);
    
    if (error.message.includes('already exists')) {
      console.log('\n💡 The enum type might already be properly configured.');
      console.log('Try restarting your server to see if the issue is resolved.');
    } else {
      throw error;
    }
  } finally {
    await sequelize.close();
  }
}

async function checkCurrentState() {
  console.log('🔍 Checking current database state...\n');
  
  try {
    // Check enum type
    const [enumCheck] = await sequelize.query(`
      SELECT t.typname, array_agg(e.enumlabel ORDER BY enumsortorder) as values
      FROM pg_type t 
      JOIN pg_enum e ON t.oid = e.enumtypid 
      WHERE t.typname = 'enum_users_faculty_role'
      GROUP BY t.typname
    `);

    if (enumCheck.length > 0) {
      console.log(`✅ Enum type exists: ${enumCheck[0].typname}`);
      const values = enumCheck[0].values;
      if (Array.isArray(values)) {
        console.log(`   Values: [${values.join(', ')}]`);
      } else {
        console.log(`   Values: ${values}`);
      }
    } else {
      console.log('❌ Enum type does not exist');
    }

    // Check column
    const [columnCheck] = await sequelize.query(`
      SELECT column_name, data_type, is_nullable, column_default, udt_name
      FROM information_schema.columns 
      WHERE table_name = 'users' AND column_name = 'faculty_role'
    `);

    if (columnCheck.length > 0) {
      const col = columnCheck[0];
      console.log(`✅ Column exists: ${col.column_name}`);
      console.log(`   Type: ${col.data_type} (${col.udt_name})`);
      console.log(`   Nullable: ${col.is_nullable}`);
      console.log(`   Default: ${col.column_default || 'none'}`);
    } else {
      console.log('❌ Column does not exist');
    }

  } catch (error) {
    console.error('❌ Error checking state:', error.message);
  } finally {
    await sequelize.close();
  }
}

// CLI handling
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  switch (command) {
    case 'check':
      await checkCurrentState();
      break;
      
    case 'fix':
    case undefined:
      await fixFacultyRoleEnum();
      break;
      
    default:
      console.log('📖 Faculty Role Enum Fix Script\n');
      console.log('Usage:');
      console.log('  node scripts/fix-faculty-role-enum.js [command]\n');
      console.log('Commands:');
      console.log('  fix (default)  - Fix the enum type issue');
      console.log('  check          - Check current database state');
      break;
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

module.exports = { fixFacultyRoleEnum, checkCurrentState };
