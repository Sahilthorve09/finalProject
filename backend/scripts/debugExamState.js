#!/usr/bin/env node
require('dotenv').config();
const { sequelize } = require('../models');

(async () => {
  try {
    await sequelize.authenticate();
    const [userRows] = await sequelize.query("SELECT id, email, department, year, semester FROM users WHERE email='student@unispider.com' LIMIT 1");
    const user = userRows[0];
    const examIds = [3,4];
    const out = { user, exams: [] };
    for (const id of examIds) {
      const [exams] = await sequelize.query('SELECT id, title, department, year, semester, is_published AS isPublished, max_attempts AS maxAttempts FROM exams WHERE id=?', { replacements: [id] });
      const [sess] = await sequelize.query('SELECT COUNT(*) AS cnt FROM exam_sessions WHERE exam_id=? AND student_id=? AND is_active=1', { replacements: [id, user.id] });
      out.exams.push({ id, info: exams[0] || null, activeSessions: sess[0]?.cnt || 0 });
    }
    console.log(JSON.stringify(out, null, 2));
    process.exit(0);
  } catch (e) {
    console.error('err', e.message || e);
    process.exit(1);
  }
})();
