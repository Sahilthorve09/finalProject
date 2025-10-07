#!/usr/bin/env node
/*
  Seed initial placement question bank (aptitude + technical MCQs) and a couple coding problems.
  Usage: node scripts/seedPlacementBank.js
*/
require('dotenv').config();

const { sequelize, BankQuestion, CodingProblem, CodingTestCase } = require('../models');

async function upsertBankQuestion(q) {
  const exists = await BankQuestion.findOne({ where: { questionText: q.questionText } });
  if (exists) return exists;
  return BankQuestion.create(q);
}

async function upsertCodingProblem(p, testcases = []) {
  const exists = await CodingProblem.findOne({ where: { title: p.title } });
  const problem = exists || await CodingProblem.create(p);
  // ensure test cases present
  for (const tc of testcases) {
    const dup = await CodingTestCase.findOne({ where: { problemId: problem.id, input: tc.input } });
    if (!dup) await CodingTestCase.create({ ...tc, problemId: problem.id });
  }
  return problem;
}

async function main() {
  try {
    // Ensure DB connection (tables are managed by server startup sync)
    await sequelize.authenticate();

    const aptitude = [
      {
        category: 'aptitude',
        topic: 'Percentages',
        tags: ['math', 'percentages'],
        difficulty: 'easy',
        questionText: 'If the price of a laptop increases from 40,000 to 46,000, what is the percentage increase?',
        options: ['10%', '12%', '15%', '8%'],
        correctAnswer: '15%',
        explanation: 'Increase = 6000 on base 40000 => 6000/40000 = 0.15 = 15%'
      },
      {
        category: 'aptitude',
        topic: 'Ratios',
        tags: ['ratio'],
        difficulty: 'easy',
        questionText: 'The ratio of boys to girls in a class is 3:2. If there are 30 students, how many girls are there?',
        options: ['12', '15', '18', '10'],
        correctAnswer: '12',
        explanation: '3:2 total 5 parts; girls = 2/5 * 30 = 12'
      },
      {
        category: 'aptitude',
        topic: 'Simple Interest',
        tags: ['interest'],
        difficulty: 'medium',
        questionText: 'Find simple interest on Rs. 5000 at 10% per annum for 2 years.',
        options: ['Rs. 500', 'Rs. 1000', 'Rs. 1500', 'Rs. 2000'],
        correctAnswer: 'Rs. 1000',
        explanation: 'SI = PRT/100 = 5000*10*2/100 = 1000'
      },
      {
        category: 'aptitude',
        topic: 'Probability',
        tags: ['probability'],
        difficulty: 'medium',
        questionText: 'A coin is tossed twice. What is the probability of getting exactly one head?',
        options: ['1/4', '1/2', '3/4', '2/3'],
        correctAnswer: '1/2',
        explanation: 'Outcomes: HH, HT, TH, TT => exactly one head in HT, TH => 2/4 = 1/2'
      },
      {
        category: 'aptitude',
        topic: 'Time and Work',
        tags: ['time-work'],
        difficulty: 'medium',
        questionText: 'A can finish a work in 10 days and B in 15 days. In how many days will both complete the work together?',
        options: ['6 days', '8 days', '9 days', '12.5 days'],
        correctAnswer: '6 days',
        explanation: 'Rate = 1/10 + 1/15 = (3+2)/30 = 1/6 => 6 days'
      }
    ];

    const tech = [
      {
        category: 'tech',
        topic: 'DBMS',
        tags: ['dbms'],
        difficulty: 'easy',
        questionText: 'Which constraint uniquely identifies a record in a table?',
        options: ['Foreign Key', 'Primary Key', 'Unique Index', 'Check'],
        correctAnswer: 'Primary Key',
        explanation: 'Primary key uniquely identifies each row.'
      },
      {
        category: 'tech',
        topic: 'Operating Systems',
        tags: ['os'],
        difficulty: 'medium',
        questionText: 'Which of the following is NOT a necessary condition for deadlock?',
        options: ['Mutual exclusion', 'Hold and wait', 'No preemption', 'Fair scheduling'],
        correctAnswer: 'Fair scheduling',
        explanation: 'Coffman conditions: mutual exclusion, hold-and-wait, no preemption, circular wait.'
      },
      {
        category: 'tech',
        topic: 'Computer Networks',
        tags: ['network'],
        difficulty: 'easy',
        questionText: 'Which protocol is connectionless?',
        options: ['TCP', 'UDP', 'HTTP', 'FTP'],
        correctAnswer: 'UDP',
        explanation: 'UDP is connectionless; TCP is connection-oriented.'
      },
      {
        category: 'tech',
        topic: 'Algorithms',
        tags: ['dsa', 'complexity'],
        difficulty: 'medium',
        questionText: 'What is the time complexity of binary search?',
        options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(1)'],
        correctAnswer: 'O(log n)',
        explanation: 'Binary search halves the search space each step => log n.'
      },
      {
        category: 'tech',
        topic: 'Web',
        tags: ['web', 'http'],
        difficulty: 'easy',
        questionText: 'HTTP 404 status code indicates:',
        options: ['OK', 'Resource not found', 'Forbidden', 'Server error'],
        correctAnswer: 'Resource not found',
        explanation: '404 Not Found.'
      }
    ];

    // Insert MCQs
    for (const q of aptitude) await upsertBankQuestion(q);
    for (const q of tech) await upsertBankQuestion(q);

    // Optional: a couple coding problems
    const p1 = await upsertCodingProblem(
      {
        title: 'Sum of Array',
        description: 'Given N and an array of N integers, print the sum.',
        difficulty: 'easy',
        tags: ['arrays','basics'],
        allowedLanguages: ['c','cpp','java','python','javascript']
      },
      [
        { input: '5\n1 2 3 4 5\n', output: '15\n', isHidden: false, weight: 1 },
        { input: '3\n-1 10 0\n', output: '9\n', isHidden: true, weight: 1 }
      ]
    );

    const p2 = await upsertCodingProblem(
      {
        title: 'Palindrome String',
        description: 'Given a string s, print YES if s is a palindrome, else NO.',
        difficulty: 'easy',
        tags: ['strings'],
        allowedLanguages: ['c','cpp','java','python','javascript']
      },
      [
        { input: 'racecar\n', output: 'YES\n', isHidden: false, weight: 1 },
        { input: 'abc\n', output: 'NO\n', isHidden: true, weight: 1 }
      ]
    );

    console.log('✅ Seeded placement bank questions and coding problems.');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
  }
}

main();