require('dotenv').config({ path: require('path').resolve(__dirname, '..', '.env') });

const { sequelize } = require('../config/database');
const { DataTypes } = require('sequelize');
const queryInterface = sequelize.getQueryInterface();

async function addTermworkCredits() {
  const transaction = await sequelize.transaction();
  
  try {
    console.log('🔄 Adding termwork credits and alternate subject support...');
    
    // Add termwork credits column
    await queryInterface.addColumn('subjects', 'termwork_credits', {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
      comment: 'Termwork credits for the subject'
    }, { transaction });

    // Add course type for categorization
    await queryInterface.addColumn('subjects', 'course_type', {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: null,
      comment: 'Course type (BS, ES, AE, VS, LL, IK, etc.)'
    }, { transaction });

    // Add alternate group for subjects like Physics/Chemistry
    await queryInterface.addColumn('subjects', 'alternate_group', {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: null,
      comment: 'Group identifier for alternate subjects (e.g., physics_chemistry)'
    }, { transaction });

    // Add hours per week columns
    await queryInterface.addColumn('subjects', 'theory_hours', {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
      comment: 'Theory hours per week (L)'
    }, { transaction });

    await queryInterface.addColumn('subjects', 'termwork_hours', {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
      comment: 'Termwork hours per week (T)'
    }, { transaction });

    await queryInterface.addColumn('subjects', 'practical_hours', {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
      comment: 'Practical hours per week (P)'
    }, { transaction });

    // Update total credits calculation comment
    await queryInterface.changeColumn('subjects', 'total_credits', {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
      comment: 'Total credits (theory + practical + termwork)'
    }, { transaction });

    await transaction.commit();
    console.log('✅ Termwork credits and alternate subject support added successfully!');
    
  } catch (error) {
    await transaction.rollback();
    console.error('❌ Migration failed:', error.message);
    throw error;
  }
}

async function main() {
  try {
    await sequelize.authenticate();
    console.log('📚 Database connected');
    
    await addTermworkCredits();
    
    console.log('✅ Migration completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  } finally {
    await sequelize.close();
  }
}

if (require.main === module) {
  main();
}

module.exports = { addTermworkCredits };
