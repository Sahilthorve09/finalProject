// Usage: node backend/scripts/setCodingTests.js --id=123
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { sequelize, CodingProblem } = require('../models');

async function main() {
  const idArg = process.argv.find(a => a.startsWith('--id='));
  if (!idArg) {
    console.error('Usage: node setCodingTests.js --id=<problemId>');
    process.exit(1);
  }
  const problemId = Number(idArg.split('=')[1]);
  if (!problemId) {
    console.error('Invalid problemId');
    process.exit(1);
  }

  // Define your tests here (edit as needed):
  const inlineTests = [
    { input: { a: 1, b: 2 }, output: 3 },
    { input: { a: 10, b: 5 }, output: 15 },
    { input: { a: -3, b: 7 }, output: 4 },
  ];

  try {
    // Ensure column exists (best-effort)
    try {
      await sequelize.query('ALTER TABLE `coding_problems` ADD COLUMN `inline_tests` JSON NULL', { raw: true });
    } catch (_) { /* ignore if already exists */ }

    const prob = await CodingProblem.findByPk(problemId);
    if (!prob) throw new Error('Problem not found: ' + problemId);

    prob.inlineTests = inlineTests;
    if (!Array.isArray(prob.allowedLanguages) || !prob.allowedLanguages.includes('javascript')) {
      prob.allowedLanguages = ['javascript'];
    }
    await prob.save();

    console.log('Updated inlineTests for problem', problemId);
    process.exit(0);
  } catch (e) {
    console.error('Error updating tests:', e);
    process.exit(1);
  }
}

main();
