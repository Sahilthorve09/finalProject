#!/usr/bin/env node
require('dotenv').config();
const { sequelize } = require('../models');
(async () => {
  try {
    await sequelize.authenticate();
    const [rows] = await sequelize.query('SELECT id, responses FROM exam_sessions WHERE id=1');
    console.log(JSON.stringify(rows, null, 2));
    process.exit(0);
  } catch (e) {
    console.error('err', e.message || e);
    process.exit(1);
  }
})();
