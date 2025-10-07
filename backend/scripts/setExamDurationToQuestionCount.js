#!/usr/bin/env node
/*
  Set exam.duration (minutes) = number of active questions for given exam IDs.
  Usage: node scripts/setExamDurationToQuestionCount.js 3,4
*/
require('dotenv').config();
const { sequelize } = require('../models');

(async () => {
  try {
    const ids = (process.argv[2] || '').split(',').map(s=>parseInt(s,10)).filter(Boolean);
    if (!ids.length) throw new Error('Pass exam IDs comma-separated. Example: node scripts/setExamDurationToQuestionCount.js 3,4');
    await sequelize.authenticate();
    for (const id of ids) {
      const [[{ cnt }]] = await sequelize.query('SELECT COUNT(*) AS cnt FROM questions WHERE exam_id=? AND is_active=1', { replacements:[id] });
      const minutes = Math.max(1, parseInt(cnt,10) || 0);
      await sequelize.query('UPDATE exams SET duration=? WHERE id=?', { replacements:[minutes, id] });
      console.log(`✅ Exam ${id} duration set to ${minutes} minute(s) based on ${cnt} question(s)`);
    }
    process.exit(0);
  } catch (e) {
    console.error('❌ Failed to set duration:', e.message || e);
    process.exit(1);
  }
})();
