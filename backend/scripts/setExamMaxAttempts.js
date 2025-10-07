#!/usr/bin/env node
require('dotenv').config();
const { sequelize } = require('../models');
(async () => {
  try {
    const ids = (process.argv[2] || '').split(',').map(s=>parseInt(s,10)).filter(Boolean);
    const max = parseInt(process.argv[3] || '3', 10);
    if (!ids.length) throw new Error('Pass exam IDs comma-separated. Example: node scripts/setExamMaxAttempts.js 3,4 3');
    await sequelize.authenticate();
    await sequelize.query(`UPDATE exams SET max_attempts=${max} WHERE id IN (${ids.map(()=>'?').join(',')})`, { replacements: ids });
    console.log(`✅ Updated maxAttempts=${max} for exams`, ids);
    process.exit(0);
  } catch (e) {
    console.error('❌ Failed to update maxAttempts:', e.message || e);
    process.exit(1);
  }
})();
