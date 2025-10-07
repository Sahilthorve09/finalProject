#!/usr/bin/env node
/*
  Ensure coding_problems and coding_test_cases tables exist with correct columns and indexes.
  Run: node scripts/fixCodingTables.js
*/
require('dotenv').config();
const { sequelize } = require('../models');

async function ensureCodingTables() {
  await sequelize.authenticate();

  // coding_problems: ensure is_active exists (if table exists with underscored columns it's fine)
  const [cpExists] = await sequelize.query("SHOW TABLES LIKE 'coding_problems'");
  if (cpExists.length === 0) {
    console.log('Creating coding_problems table...');
    await sequelize.query(`CREATE TABLE coding_problems (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      difficulty ENUM('easy','medium','hard') NOT NULL DEFAULT 'medium',
      tags JSON NULL,
      allowed_languages JSON NOT NULL,
      starter_code JSON NULL,
      constraints TEXT NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      created_at DATETIME NOT NULL,
      updated_at DATETIME NOT NULL,
      INDEX coding_problems_difficulty (difficulty),
      INDEX coding_problems_is_active (is_active)
    ) ENGINE=InnoDB;`);
    console.log('Created coding_problems. ✅');
  } else {
    console.log('coding_problems table already exists. ✅');
  }

  // coding_test_cases
  const [ctcExists] = await sequelize.query("SHOW TABLES LIKE 'coding_test_cases'");
  if (ctcExists.length === 0) {
    console.log('Creating coding_test_cases table...');
    await sequelize.query(`CREATE TABLE coding_test_cases (
      id INT AUTO_INCREMENT PRIMARY KEY,
      problem_id INT NOT NULL,
      input TEXT NOT NULL,
      output TEXT NOT NULL,
      is_hidden TINYINT(1) NOT NULL DEFAULT 1,
      weight INT NOT NULL DEFAULT 1,
      created_at DATETIME NOT NULL,
      updated_at DATETIME NOT NULL,
      CONSTRAINT fk_ctc_problem FOREIGN KEY (problem_id) REFERENCES coding_problems(id) ON DELETE CASCADE,
      INDEX coding_test_cases_problem_id (problem_id),
      INDEX coding_test_cases_is_hidden (is_hidden)
    ) ENGINE=InnoDB;`);
    console.log('Created coding_test_cases. ✅');
  } else {
    console.log('coding_test_cases table already exists. ✅');
  }
}

(async () => {
  try {
    await ensureCodingTables();
    process.exit(0);
  } catch (e) {
    console.error('❌ Failed to ensure coding tables:', e.message || e);
    process.exit(1);
  }
})();
