#!/usr/bin/env node
require('dotenv').config();
const { sequelize } = require('../models');
(async () => {
  try {
    await sequelize.authenticate();
    await sequelize.query(`CREATE TABLE IF NOT EXISTS weekly_tests (
      id INT AUTO_INCREMENT PRIMARY KEY,
      week_start DATE NOT NULL,
      week_end DATE NOT NULL,
      aptitude_exam_id INT NULL,
      technical_exam_id INT NULL,
      coding_problem_ids JSON NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      created_at DATETIME NOT NULL,
      updated_at DATETIME NOT NULL
    ) ENGINE=InnoDB;`);
    console.log('weekly_tests ensured ✅');
    process.exit(0);
  } catch (e) {
    console.error('❌ weekly_tests ensure failed:', e.message || e);
    process.exit(1);
  }
})();
