// Seed a simple coding problem with test cases
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { sequelize, CodingProblem } = require('../models');

async function main() {
  try {
    // Ensure inline_tests column exists (best-effort)
    try {
      await sequelize.query("ALTER TABLE `coding_problems` ADD COLUMN `inline_tests` JSON NULL", { raw: true });
    } catch (e) { /* ignore if exists */ }

    const [problem, created] = await CodingProblem.findOrCreate({
      where: { title: 'Sum of two numbers' },
      defaults: {
        description: 'Given an input object {a:number,b:number}, return a+b. Implement function solve(input).',
        difficulty: 'easy',
        allowedLanguages: ['javascript'],
        starterCode: { javascript: 'function solve(input){\n  // input: {a:number,b:number}\n  return 0;\n}\n' },
        inlineTests: [
          { input: { a: 1, b: 2 }, output: 3 },
          { input: { a: 10, b: 5 }, output: 15 },
          { input: { a: -3, b: 7 }, output: 4 }
        ],
        constraints: '1 <= |a|,|b| <= 10^9',
        isActive: true,
      }
    });
    console.log(created ? 'Created problem id: ' + problem.id : 'Existing problem id: ' + problem.id);
    process.exit(0);
  } catch (e) {
    console.error('seed error', e);
    process.exit(1);
  }
}

main();
