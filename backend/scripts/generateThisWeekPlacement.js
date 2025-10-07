#!/usr/bin/env node
/*
  Generate current week's placement tests directly (bypasses API route).
  Run: node scripts/generateThisWeekPlacement.js
*/
require('dotenv').config();
const { sequelize, Exam, Question, BankQuestion, CodingProblem, WeeklyTest } = require('../models');
const { Op, literal } = require('sequelize');

function startOfMonday(d = new Date()){
  const date = new Date(d);
  const day = date.getDay();
  const diff = (day === 0 ? -6 : 1 - day);
  date.setDate(date.getDate() + diff);
  date.setHours(0,0,0,0);
  return date;
}

function formatDateLocal(date) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth()+1).padStart(2,'0');
  const dd = String(date.getDate()).padStart(2,'0');
  return `${yyyy}-${mm}-${dd}`;
}

(async () => {
  try {
    await sequelize.authenticate();

    const weekStart = startOfMonday(new Date());
    const weekEnd = new Date(weekStart); weekEnd.setDate(weekStart.getDate()+6);

    const aptitudeQs = await BankQuestion.findAll({ where:{ category:'aptitude', isActive:true }, order: literal('RAND()'), limit: 5 });
    const techQs = await BankQuestion.findAll({ where:{ category:'tech', isActive:true }, order: literal('RAND()'), limit: 5 });
    const codingProblems = await CodingProblem.findAll({ where:{ isActive: true }, order: literal('RAND()'), limit: 2 });

    const mkExam = async (title) => Exam.create({
      title,
      description: 'Weekly placement test',
      subject: 'Placement',
      department: 'Computer Science and Engineering',
      year: 2,
      semester: 3,
      examType: 'quiz',
      totalMarks: 100,
      passingMarks: 40,
      duration: title.includes('Coding') ? 60 : 30,
      startTime: weekStart,
      endTime: weekEnd,
      instructions: 'No negative marking. Do not refresh. Submit before time ends.',
      isPublished: true,
      createdBy: 1
    });

    const aptitudeExam = await mkExam('Weekly Aptitude');
    const technicalExam = await mkExam('Weekly Technical MCQ');

    let orderIndex = 1;
    for (const q of aptitudeQs) {
      await Question.create({
        examId: aptitudeExam.id,
        questionText: q.questionText,
        questionType: 'multiple-choice',
        marks: 1,
        orderIndex: orderIndex++,
        options: q.options,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation || null,
        difficulty: q.difficulty,
        tags: q.tags || null,
        isRequired: true,
        isActive: true
      });
    }

    orderIndex = 1;
    for (const q of techQs) {
      await Question.create({
        examId: technicalExam.id,
        questionText: q.questionText,
        questionType: 'multiple-choice',
        marks: 1,
        orderIndex: orderIndex++,
        options: q.options,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation || null,
        difficulty: q.difficulty,
        tags: q.tags || null,
        isRequired: true,
        isActive: true
      });
    }

    const weekly = await WeeklyTest.create({
      weekStart: formatDateLocal(weekStart),
      weekEnd: formatDateLocal(weekEnd),
      aptitudeExamId: aptitudeExam.id,
      technicalExamId: technicalExam.id,
      codingProblemIds: codingProblems.map(p => p.id),
      isActive: true
    });

    console.log(JSON.stringify({ weekly, aptitudeExamId: aptitudeExam.id, technicalExamId: technicalExam.id, codingProblemIds: codingProblems.map(p=>p.id) }, null, 2));
    process.exit(0);
  } catch (e) {
    console.error('❌ Failed to generate week:', e.message || e);
    process.exit(1);
  }
})();
