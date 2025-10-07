#!/usr/bin/env node
/*
  Reset exam attempts for a student by removing exam_sessions and exam_results
  for a given exam. Useful in dev/test to allow retrying when maxAttempts=1.

  Usage:
    node scripts/resetExamAttempts.js --examId 3 --studentEmail student@unispider.com
    node scripts/resetExamAttempts.js --examId 4 --studentId 3
*/
require('dotenv').config();
const { sequelize } = require('../models');

function parseArgs(){
  const args = process.argv.slice(2);
  const out = {};
  for (let i=0;i<args.length;i++){
    const a = args[i];
    if (a === '--examId') out.examId = parseInt(args[++i], 10);
    else if (a === '--studentEmail') out.studentEmail = args[++i];
    else if (a === '--studentId') out.studentId = parseInt(args[++i], 10);
  }
  return out;
}

(async () => {
  try {
    const { examId, studentEmail, studentId: sid } = parseArgs();
    if (!examId || (!studentEmail && !sid)){
      console.error('❌ Usage: --examId <id> --studentEmail <email> | --studentId <id>');
      process.exit(1);
    }

    await sequelize.authenticate();

    let studentId = sid;
    if (!studentId){
      const [rows] = await sequelize.query('SELECT id FROM users WHERE email=? LIMIT 1', { replacements: [studentEmail]});
      if (!rows || rows.length === 0){
        throw new Error(`Student not found for email ${studentEmail}`);
      }
      studentId = rows[0].id;
    }

    // Delete results first due to FK
    await sequelize.query('DELETE FROM exam_results WHERE exam_id=? AND student_id=?', { replacements: [examId, studentId]});
    // Then delete sessions
    await sequelize.query('DELETE FROM exam_sessions WHERE exam_id=? AND student_id=?', { replacements: [examId, studentId]});

    console.log('✅ Reset attempts for', { examId, studentId });
    process.exit(0);
  } catch (e) {
    console.error('❌ Failed to reset attempts:', e.message || e);
    process.exit(1);
  }
})();
