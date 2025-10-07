#!/usr/bin/env node
require('dotenv').config();
const { sequelize, BankQuestion, CodingProblem } = require('../models');
(async () => {
  try {
    await sequelize.authenticate();
    const a = await BankQuestion.count({ where: { category: 'aptitude', isActive: true } });
    const t = await BankQuestion.count({ where: { category: 'tech', isActive: true } });
    const c = await CodingProblem.count({ where: { isActive: true } });
    console.log(JSON.stringify({ aptitude:a, tech:t, coding:c }, null, 2));
  } catch (e) {
    console.error('error', e.message || e);
    process.exit(1);
  } finally {
    process.exit(0);
  }
})();
