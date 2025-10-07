#!/usr/bin/env node
/*
  Align current weekly placement exams (aptitude + technical) to a specific
  department/year/semester so students from that cohort can take them.

  Usage examples:
    node scripts/alignWeeklyExamsToStudent.js --department "Computer Science and Engineering" --year 2 --semester 3

  This updates the exams referenced by the latest active weekly_tests row.
*/
require('dotenv').config();
const { sequelize } = require('../models');

function parseArgs() {
  const args = process.argv.slice(2);
  const out = {};
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--department') out.department = args[++i];
    else if (a === '--year') out.year = parseInt(args[++i], 10);
    else if (a === '--semester') out.semester = parseInt(args[++i], 10);
  }
  return out;
}

(async () => {
  try {
    const { department, year, semester } = parseArgs();
    if (!department || !year || !semester) {
      console.error('❌ Missing args. Use: --department "Dept Name" --year 2 --semester 3');
      process.exit(1);
    }

    await sequelize.authenticate();

    const [weeklyRows] = await sequelize.query(
      "SELECT id, aptitude_exam_id AS aptitudeExamId, technical_exam_id AS technicalExamId FROM weekly_tests WHERE is_active=1 ORDER BY id DESC LIMIT 1"
    );

    if (!weeklyRows || weeklyRows.length === 0) {
      console.error('❌ No active weekly_tests row found. Generate the week first.');
      process.exit(1);
    }

    const weekly = weeklyRows[0];

    const updateSql = `UPDATE exams SET department=?, year=?, semester=? WHERE id IN (?, ?)`;
    await sequelize.query(updateSql, { replacements: [department, year, semester, weekly.aptitudeExamId, weekly.technicalExamId] });

    console.log('✅ Updated exams to:', { department, year, semester, examIds: [weekly.aptitudeExamId, weekly.technicalExamId] });
    process.exit(0);
  } catch (e) {
    console.error('❌ Failed to align exams:', e.message || e);
    process.exit(1);
  }
})();
