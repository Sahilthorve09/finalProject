require('dotenv').config();
const { sequelize } = require('./config/database');
const { University, Department } = require('./models');

async function ensureUniversity() {
  const t = await sequelize.transaction();
  try {
    // Upsert Alard University
    let uni = await University.findOne({ where: { code: 'ALARD' }, transaction: t });
    if (!uni) {
      uni = await University.findOne({ where: { name: 'Alard University' }, transaction: t });
      if (uni) {
        console.log('ℹ️  University with name Alard University already exists but with a different code.');
      }
    }
    if (!uni) {
      uni = await University.create({
        name: 'Alard University',
        code: 'ALARD',
        location: 'Pune, Maharashtra',
        type: 'Private',
        establishedYear: 2005,
        website: 'https://www.alarduniversity.edu.in',
        email: 'info@alarduniversity.edu.in',
        phone: '+91-0000000000',
        address: 'Pune, Maharashtra, India',
        isActive: true,
      }, { transaction: t });
      console.log('✅ Created university: Alard University (ALARD)');
    } else {
      console.log('ℹ️  University already exists: Alard University (ALARD)');
    }

    // Ensure a few common departments exist
    const departments = [
      { name: 'Computer Science and Engineering', code: 'CSE' },
      { name: 'Electronics and Communication Engineering', code: 'ECE' },
      { name: 'Mechanical Engineering', code: 'ME' },
      { name: 'Civil Engineering', code: 'CE' },
    ];

    for (const d of departments) {
      const exists = await Department.findOne({ where: { universityId: uni.id, code: d.code }, transaction: t });
      if (!exists) {
        await Department.create({
          universityId: uni.id,
          name: d.name,
          code: d.code,
          isActive: true,
        }, { transaction: t });
        console.log(`✅ Created department: ${d.code} (${d.name})`);
      } else {
        console.log(`ℹ️  Department already exists: ${d.code}`);
      }
    }

    await t.commit();
    console.log('🎉 Seeding completed.');
  } catch (err) {
    await t.rollback();
    console.error('❌ Seeding failed:', err);
    process.exit(1);
  } finally {
    await sequelize.close();
  }
}

ensureUniversity();
