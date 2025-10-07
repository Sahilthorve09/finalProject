const fs = require('fs');
const path = require('path');
require('dotenv').config();

const { BankQuestion } = require('../models');

async function seedPlacementQuestions() {
  try {
    console.log('🌱 Starting placement questions seeding...');

    // Read sample data files
    const aptitudeData = JSON.parse(
      fs.readFileSync(path.join(__dirname, '../sample-data/aptitude-questions.json'), 'utf8')
    );
    
    const technicalData = JSON.parse(
      fs.readFileSync(path.join(__dirname, '../sample-data/technical-questions.json'), 'utf8')
    );

    // Combine all questions
    const allQuestions = [...aptitudeData, ...technicalData];

    console.log(`📚 Found ${aptitudeData.length} aptitude questions`);
    console.log(`💻 Found ${technicalData.length} technical questions`);
    console.log(`📝 Total questions to seed: ${allQuestions.length}`);

    // Clear existing questions
    await BankQuestion.destroy({ where: {} });
    console.log('🗑️ Cleared existing questions');

    // Insert new questions
    const inserted = await BankQuestion.bulkCreate(allQuestions.map(q => ({
      category: q.category,
      topic: q.topic,
      tags: q.tags,
      difficulty: q.difficulty,
      questionText: q.questionText,
      options: q.options,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation,
      isActive: true
    })));

    console.log(`✅ Successfully seeded ${inserted.length} placement questions`);
    console.log(`   - ${aptitudeData.length} aptitude questions`);
    console.log(`   - ${technicalData.length} technical questions`);

    // Verify the data
    const aptitudeCount = await BankQuestion.count({ where: { category: 'aptitude', isActive: true } });
    const technicalCount = await BankQuestion.count({ where: { category: 'technical', isActive: true } });
    
    console.log('\n📊 Verification:');
    console.log(`   - Aptitude questions in DB: ${aptitudeCount}`);
    console.log(`   - Technical questions in DB: ${technicalCount}`);
    console.log(`   - Total questions in DB: ${aptitudeCount + technicalCount}`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding placement questions:', error);
    process.exit(1);
  }
}

// Run the seeder if called directly
if (require.main === module) {
  seedPlacementQuestions();
}

module.exports = { seedPlacementQuestions };
