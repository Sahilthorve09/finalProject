const mysql = require('mysql2/promise');
require('dotenv').config();

async function cleanupIndexes() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
  });

  try {
    console.log('🔧 Starting comprehensive index cleanup...');
    
    // Tables to clean up
    const tablesToCleanup = [
      {
        table: 'users',
        duplicatePatterns: [
          { pattern: 'email', keep: 'email' },
          { pattern: 'roll_number', keep: 'roll_number' },
          { pattern: 'student_id', keep: 'student_id' }
        ]
      },
      {
        table: 'universities',
        duplicatePatterns: [
          { pattern: 'name', keep: 'name' },
          { pattern: 'code', keep: 'code' }
        ]
      }
    ];

    for (const tableConfig of tablesToCleanup) {
      console.log(`\n📋 Cleaning up table: ${tableConfig.table}`);
      
      // Get all current indexes for this table
      const [indexes] = await connection.execute(`SHOW INDEX FROM ${tableConfig.table}`);
      console.log(`Found ${indexes.length} indexes in ${tableConfig.table}`);

      // Clean up duplicate indexes for each pattern
      for (const { pattern, keep } of tableConfig.duplicatePatterns) {
        const duplicateIndexes = indexes.filter(idx => 
          idx.Key_name.includes(pattern) && idx.Key_name !== keep
        );
        
        console.log(`Found ${duplicateIndexes.length} duplicate indexes for pattern '${pattern}'`);
        
        for (const idx of duplicateIndexes) {
          try {
            console.log(`  Dropping duplicate ${pattern} index: ${idx.Key_name}`);
            await connection.execute(`ALTER TABLE ${tableConfig.table} DROP INDEX \`${idx.Key_name}\``);
          } catch (error) {
            console.warn(`  ⚠️  Failed to drop ${idx.Key_name}:`, error.message);
          }
        }
      }
      
      // Check final index count for this table
      const [finalIndexes] = await connection.execute(`SHOW INDEX FROM ${tableConfig.table}`);
      console.log(`✅ ${tableConfig.table} cleanup complete! Now has ${finalIndexes.length} indexes`);
    }
    
    console.log('\n🎉 All tables cleaned up successfully!');
    
    // Show final summary
    console.log('\n📊 Final Index Summary:');
    for (const tableConfig of tablesToCleanup) {
      const [finalIndexes] = await connection.execute(`SHOW INDEX FROM ${tableConfig.table}`);
      console.log(`\n${tableConfig.table} (${finalIndexes.length} indexes):`);
      const uniqueIndexNames = [...new Set(finalIndexes.map(idx => idx.Key_name))];
      for (const indexName of uniqueIndexNames) {
        const columns = finalIndexes.filter(idx => idx.Key_name === indexName).map(idx => idx.Column_name).join(', ');
        console.log(`  - ${indexName} on (${columns})`);
      }
    }

  } catch (error) {
    console.error('❌ Error during cleanup:', error);
  } finally {
    await connection.end();
  }
}

cleanupIndexes();
