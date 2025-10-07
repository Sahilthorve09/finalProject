#!/usr/bin/env node
/*
  Fix bank_questions table by ensuring the `isActive` column exists.
  Run: node scripts/fixBankQuestions.js
*/
require('dotenv').config();
const { sequelize } = require('../models');

async function ensureIsActiveColumn() {
  const [rows] = await sequelize.query("SHOW COLUMNS FROM bank_questions LIKE 'isActive'");
  if (rows && rows.length > 0) {
    console.log('isActive column already exists. ✅');
    return;
  }
  console.log('Adding isActive column to bank_questions...');
  await sequelize.query("ALTER TABLE bank_questions ADD COLUMN isActive TINYINT(1) NOT NULL DEFAULT 1 AFTER explanation");
  console.log('Added isActive column. ✅');
}

(async () => {
  try {
    await sequelize.authenticate();
    await ensureIsActiveColumn();
    process.exit(0);
  } catch (e) {
    console.error('❌ Failed to fix bank_questions:', e.message || e);
    process.exit(1);
  }
})();
