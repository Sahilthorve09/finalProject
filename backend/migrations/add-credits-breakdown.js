require('dotenv').config({ path: require('path').resolve(__dirname, '..', '.env') });

const { sequelize } = require('../config/database');
const { DataTypes } = require('sequelize');
const queryInterface = sequelize.getQueryInterface();

async function addCreditsBreakdown() {
  const transaction = await sequelize.transaction();
  
  try {
    console.log('🔄 Adding credits breakdown columns to subjects table...');
    
    // Add new columns for theory and practical credits
    await queryInterface.addColumn('subjects', 'theory_credits', {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
      comment: 'Theory credits for the subject'
    }, { transaction });

    await queryInterface.addColumn('subjects', 'practical_credits', {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
      comment: 'Practical credits for the subject'
    }, { transaction });

    await queryInterface.addColumn('subjects', 'total_credits', {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
      comment: 'Total credits (theory + practical)'
    }, { transaction });

    await queryInterface.addColumn('subjects', 'has_practical', {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: 'Whether subject has practical component'
    }, { transaction });

    await queryInterface.addColumn('subjects', 'semester', {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
      validate: {
        min: 1,
        max: 8
      },
      comment: 'Semester number (1-8)'
    }, { transaction });

    // Update the existing credits column comment
    await queryInterface.changeColumn('subjects', 'credits', {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
      comment: 'Legacy credits column - use theory_credits, practical_credits, total_credits for new implementations'
    }, { transaction });

    await transaction.commit();
    console.log('✅ Credits breakdown columns added successfully!');
    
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
    
    await addCreditsBreakdown();
    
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

module.exports = { addCreditsBreakdown };
