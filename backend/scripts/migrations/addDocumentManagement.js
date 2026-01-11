const { sequelize } = require('../../config/database');
const { QueryTypes } = require('sequelize');

/**
 * Migration script to add file management capabilities
 * - Creates the documents table
 * - Adds profile_picture_id field to users table
 * - Sets up proper relationships and indexes
 */

const addDocumentManagement = async () => {
  const transaction = await sequelize.transaction();
  
  try {
    console.log('Starting file management migration...');

    // 1. Create Documents table
    console.log('Creating documents table...');
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS documents (
        id SERIAL PRIMARY KEY,
        file_name VARCHAR(255) NOT NULL,
        original_name VARCHAR(255) NOT NULL,
        file_path VARCHAR(500) NOT NULL,
        file_size INTEGER NOT NULL,
        mime_type VARCHAR(100) NOT NULL,
        file_extension VARCHAR(10) NOT NULL,
        category VARCHAR(50) NOT NULL DEFAULT 'other',
        uploaded_by_id INTEGER NOT NULL,
        associated_entity_type VARCHAR(50),
        associated_entity_id INTEGER,
        is_public BOOLEAN DEFAULT FALSE,
        download_count INTEGER DEFAULT 0,
        last_accessed_at TIMESTAMP,
        description TEXT,
        tags JSONB,
        metadata JSONB,
        is_active BOOLEAN DEFAULT TRUE,
        expires_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW(),
        
        -- Foreign key constraints
        CONSTRAINT fk_documents_uploaded_by FOREIGN KEY (uploaded_by_id) REFERENCES users(id),
        
        -- Check constraints
        CONSTRAINT chk_category CHECK (category IN (
          'profile_picture', 'assignment', 'study_material', 'resume', 
          'certificate', 'transcript', 'document', 'timetable', 'other'
        ))
      );
    `, { transaction, type: QueryTypes.RAW });

    // 2. Add profile_picture_id field to users table if it doesn't exist
    console.log('Adding profile_picture_id to users table...');
    
    // Check if column exists first
    const columnExists = await sequelize.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' AND column_name = 'profile_picture_id';
    `, { transaction, type: QueryTypes.SELECT });

    if (columnExists.length === 0) {
      await sequelize.query(`
        ALTER TABLE users 
        ADD COLUMN profile_picture_id INTEGER,
        ADD CONSTRAINT fk_users_profile_picture FOREIGN KEY (profile_picture_id) REFERENCES documents(id);
      `, { transaction, type: QueryTypes.RAW });
    } else {
      console.log('profile_picture_id column already exists in users table');
    }

    // 3. Create indexes for better performance
    console.log('Creating indexes...');
    
    const indexQueries = [
      'CREATE INDEX IF NOT EXISTS idx_documents_uploaded_by ON documents(uploaded_by_id);',
      'CREATE INDEX IF NOT EXISTS idx_documents_category ON documents(category);',
      'CREATE INDEX IF NOT EXISTS idx_documents_entity ON documents(associated_entity_type, associated_entity_id);',
      'CREATE INDEX IF NOT EXISTS idx_documents_active ON documents(is_active);',
      'CREATE INDEX IF NOT EXISTS idx_documents_expires ON documents(expires_at);',
      'CREATE INDEX IF NOT EXISTS idx_documents_created ON documents(created_at);',
      'CREATE INDEX IF NOT EXISTS idx_users_profile_picture ON users(profile_picture_id);'
    ];

    for (const query of indexQueries) {
      try {
        await sequelize.query(query, { transaction, type: QueryTypes.RAW });
      } catch (error) {
        if (error.message.includes('already exists')) {
          console.log(`Index already exists: ${query.split(' ')[5]}`);
        } else {
          throw error;
        }
      }
    }

    // 4. Update updated_at trigger for documents table
    console.log('Creating updated_at trigger for documents table...');
    await sequelize.query(`
      CREATE OR REPLACE FUNCTION update_updated_at_column()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = NOW();
        RETURN NEW;
      END;
      $$ language 'plpgsql';
    `, { transaction, type: QueryTypes.RAW });

    await sequelize.query(`
      DROP TRIGGER IF EXISTS update_documents_updated_at ON documents;
      CREATE TRIGGER update_documents_updated_at
        BEFORE UPDATE ON documents
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
    `, { transaction, type: QueryTypes.RAW });

    await transaction.commit();
    console.log('✅ File management migration completed successfully!');

    // 5. Verify the migration
    console.log('Verifying migration...');
    const documentsTableExists = await sequelize.query(`
      SELECT table_name FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_name = 'documents';
    `, { type: QueryTypes.SELECT });

    const profilePictureColumnExists = await sequelize.query(`
      SELECT column_name FROM information_schema.columns 
      WHERE table_name = 'users' AND column_name = 'profile_picture_id';
    `, { type: QueryTypes.SELECT });

    console.log('Migration verification:');
    console.log(`- Documents table: ${documentsTableExists.length > 0 ? '✅ Created' : '❌ Failed'}`);
    console.log(`- Profile picture column: ${profilePictureColumnExists.length > 0 ? '✅ Added' : '❌ Failed'}`);

    return {
      success: true,
      message: 'File management migration completed successfully',
      details: {
        documentsTableCreated: documentsTableExists.length > 0,
        profilePictureColumnAdded: profilePictureColumnExists.length > 0
      }
    };

  } catch (error) {
    await transaction.rollback();
    console.error('❌ Error during file management migration:', error);
    throw error;
  }
};

// Rollback function (for development/testing)
const rollbackDocumentManagement = async () => {
  const transaction = await sequelize.transaction();
  
  try {
    console.log('Rolling back file management migration...');

    // Remove profile_picture_id from users table
    console.log('Removing profile_picture_id from users table...');
    await sequelize.query(`
      ALTER TABLE users 
      DROP CONSTRAINT IF EXISTS fk_users_profile_picture,
      DROP COLUMN IF EXISTS profile_picture_id;
    `, { transaction, type: QueryTypes.RAW });

    // Drop documents table
    console.log('Dropping documents table...');
    await sequelize.query(`
      DROP TABLE IF EXISTS documents CASCADE;
    `, { transaction, type: QueryTypes.RAW });

    // Drop trigger function
    await sequelize.query(`
      DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;
    `, { transaction, type: QueryTypes.RAW });

    await transaction.commit();
    console.log('✅ File management migration rollback completed successfully!');

    return {
      success: true,
      message: 'File management migration rollback completed successfully'
    };

  } catch (error) {
    await transaction.rollback();
    console.error('❌ Error during rollback:', error);
    throw error;
  }
};

// Run migration if called directly
if (require.main === module) {
  addDocumentManagement()
    .then((result) => {
      console.log('Migration result:', result);
      process.exit(0);
    })
    .catch((error) => {
      console.error('Migration failed:', error);
      process.exit(1);
    });
}

module.exports = {
  addDocumentManagement,
  rollbackDocumentManagement
};
