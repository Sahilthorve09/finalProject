const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const { sequelize } = require('../config/database');
const { Subject, University, Department } = require('../models');

async function main() {
  try {
    console.log('Connecting to database...');
    await sequelize.authenticate();
    console.log('Connected.');

    // Try to find Alard University first (seeded by initializeDatabase)
    let uni = await University.findOne({ where: { code: 'ALRD' } });
    if (!uni) {
      console.warn('ALRD university not found. Picking the first available university.');
      uni = await University.findOne();
    }
    if (!uni) {
      throw new Error('No university found in database. Please seed universities first.');
    }

    // Prefer CSE department under that university, otherwise first dept in the same uni
    let dept = await Department.findOne({ where: { universityId: uni.id, code: 'CSE' } });
    if (!dept) {
      dept = await Department.findOne({ where: { universityId: uni.id } });
    }
    if (!dept) {
      throw new Error('No department found for the selected university. Please seed departments first.');
    }

    const tsSuffix = String(Date.now()).slice(-6);
    const subjectPayload = {
      name: 'Dummy Subject for Testing',
      code: `DUM${tsSuffix}`,
      universityId: uni.id,
      departmentId: dept.id,
      department: dept.name || 'Engineering', // legacy column required
      year: 2,
      credits: 3,
      isActive: true,
    };

    console.log('Creating subject:', subjectPayload);
    const created = await Subject.create(subjectPayload);
    console.log('✅ Created subject:', {
      id: created.id,
      name: created.name,
      code: created.code,
      universityId: created.universityId,
      departmentId: created.departmentId,
      year: created.year,
      credits: created.credits,
      isActive: created.isActive,
    });

    process.exit(0);
  } catch (err) {
    console.error('❌ Failed to add dummy subject:', err.message);
    process.exit(1);
  }
}

main();
