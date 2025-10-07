#!/usr/bin/env node
require('dotenv').config();
const { sequelize } = require('../models');
(async () => {
  try {
    await sequelize.authenticate();
    const id = parseInt(process.argv[2] || '3', 10);
    await sequelize.query(`UPDATE exams SET show_results_immediately=1 WHERE id=${id}`);
    console.log(`Updated exam ${id} to show results immediately`);
    process.exit(0);
  } catch (e) {
    console.error('❌ update failed:', e.message || e);
    process.exit(1);
  }
})();
