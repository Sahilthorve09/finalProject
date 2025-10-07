const express = require('express');
const router = express.Router();
const { Op, fn, col, literal } = require('sequelize');
const { auth } = require('../middleware/auth');
const { Exam, Question, User, BankQuestion, CodingProblem, CodingTestCase, WeeklyTest, ExamSession, ExamResult, PlacementResult } = require('../models');

// Simple in-memory SSE clients registry for MCQ bank updates
const mcqSseClients = new Set();
function sseBroadcast(event) {
  const payload = `data: ${JSON.stringify(event)}\n\n`;
  for (const res of mcqSseClients) {
    try { res.write(payload); } catch(_) {}
  }
}

// Public SSE endpoint to notify clients when MCQ bank changes
router.get('/questions/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders && res.flushHeaders();

  // Initial ping to keep connection open on some proxies
  res.write(`event: ping\n`);
  res.write(`data: {"ok":true}\n\n`);

  mcqSseClients.add(res);

  req.on('close', () => {
    mcqSseClients.delete(res);
    try { res.end(); } catch(_) {}
  });
});

function getNextMonday(from = new Date()){
  const d = new Date(from);
  const day = d.getDay(); // 0=Sun..6=Sat
  const diff = (8 - day) % 7 || 7; // days until next Monday
  d.setDate(d.getDate() + diff);
  d.setHours(0,0,0,0);
  return d;
}

function startOfMonday(d = new Date()){
  const date = new Date(d);
  const day = date.getDay();
  const diff = (day === 0 ? -6 : 1 - day); // move to Monday of current week
  date.setDate(date.getDate() + diff);
  date.setHours(0,0,0,0);
  return date;
}

function formatDateLocal(date) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

async function ensurePlacementTables() {
  try {
    await WeeklyTest.sync();
    await BankQuestion.sync();
    await CodingProblem.sync();
  } catch (e) {
    console.error('ensurePlacementTables error:', e);
  }
}

// Generate next week's tests (Admin only)
router.post('/generate-week', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'admin') return res.status(403).json({ success:false, message:'Admin access required' });

    await ensurePlacementTables();

    const { aptitudeCount = 20, techCount = 20, codingCount = 2, techTags = [], period = 'next' } = req.body || {};

    // Determine target week: 'current' => this Monday-Sunday; 'next' (default) => next Monday-Sunday
    const baseDate = new Date();
    const weekStart = (String(period).toLowerCase() === 'current') ? startOfMonday(baseDate) : getNextMonday(baseDate);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);

    // Sample aptitude questions
    const aptitudeQs = await BankQuestion.findAll({
      where: { category: 'aptitude', isActive: true },
      order: literal('RANDOM()'),
      limit: aptitudeCount
    });

    // Sample tech questions (optionally filter by tags)
    const techWhere = { category: 'technical', isActive: true };
    if (techTags && techTags.length) {
      techWhere[Op.and] = techTags.map(t => literal(`tags @> '"${t}"'`));
    }
    const techQs = await BankQuestion.findAll({ where: techWhere, order: literal('RANDOM()'), limit: techCount });

    // Create Exams for aptitude and tech
    const mkExam = async (title) => Exam.create({
      title,
      description: 'Weekly placement test',
      subject: 'Placement',
      department: 'Placement',
      year: 1,
      semester: 1,
      examType: 'quiz',
      totalMarks: 100,
      passingMarks: 40,
      duration: title.includes('Coding') ? 60 : 30,
      startTime: weekStart,
      endTime: weekEnd,
      instructions: 'No negative marking. Do not refresh. Submit before time ends.',
      isPublished: true,
      createdBy: req.user.id
    });

    const aptitudeExam = await mkExam('Weekly Aptitude');
    const technicalExam = await mkExam('Weekly Technical MCQ');

    const cloneToExam = async (exam, questions) => {
      let orderIndex = 1;
      for (const q of questions) {
        await Question.create({
          examId: exam.id,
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
    };

    await cloneToExam(aptitudeExam, aptitudeQs);
    await cloneToExam(technicalExam, techQs);

    // Dynamic duration: 1 minute per question
    try {
      await aptitudeExam.update({ duration: Math.max(1, aptitudeQs.length) });
      await technicalExam.update({ duration: Math.max(1, techQs.length) });
    } catch (e) {
      console.warn('Failed to set dynamic duration:', e.message);
    }

    // Sample coding problems
    const codingProblems = await CodingProblem.findAll({ where: { isActive: true }, order: literal('RANDOM()'), limit: codingCount });

    // Store weekly mapping
const weekly = await WeeklyTest.create({
      weekStart: formatDateLocal(weekStart),
      weekEnd: formatDateLocal(weekEnd),
      aptitudeExamId: aptitudeExam.id,
      technicalExamId: technicalExam.id,
      codingProblemIds: codingProblems.map(p => p.id),
      isActive: true
    });

    return res.json({ success: true, data: { weekly, aptitudeExam, technicalExam, codingProblems } });
  } catch (e) {
    console.error('generate-week error:', e);
    res.status(500).json({ success:false, message:'Server error' });
  }
});

// List available tests for the current week (Student)
router.get('/available', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'student') return res.status(403).json({ success:false, message:'Student access required' });

    await ensurePlacementTables();
    const today = new Date();
const weekStartDate = startOfMonday(today);
    const weekEnd = new Date(weekStartDate);
    weekEnd.setDate(weekEnd.getDate()+6);
    const weekStartStr = formatDateLocal(weekStartDate);
    const weekEndStr = formatDateLocal(weekEnd);

const weekly = await WeeklyTest.findOne({ where: { isActive: true, weekStart: { [Op.lte]: weekStartStr }, weekEnd: { [Op.gte]: weekEndStr } } });
    if (!weekly) return res.json({ success: true, data: { aptitudeExam: null, technicalExam: null, codingProblems: [] } });

    const codingProblems = weekly.codingProblemIds && weekly.codingProblemIds.length
      ? await CodingProblem.findAll({ where: { id: weekly.codingProblemIds } })
      : [];

    res.json({ success:true, data: {
      week: { start: weekly.weekStart, end: weekly.weekEnd },
      aptitudeExamId: weekly.aptitudeExamId,
      technicalExamId: weekly.technicalExamId,
      codingProblems: codingProblems.map(p => ({ id: p.id, title: p.title, difficulty: p.difficulty }))
    }});
  } catch (e) {
    if (e && e.original && e.original.code === 'ER_NO_SUCH_TABLE') {
      // Gracefully handle missing tables by returning empty set
      return res.json({ success: true, data: { aptitudeExam: null, technicalExam: null, codingProblems: [] } });
    }
    console.error('available tests error:', e);
    res.status(500).json({ success:false, message:'Server error' });
  }
});

// Get placement test cards for student portal (separate aptitude & technical)
router.get('/test-cards', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'student') return res.status(403).json({ success:false, message:'Student access required' });

    await ensurePlacementTables();
    
    // Count available questions by category
    const aptitudeCount = await BankQuestion.count({ where: { category: 'aptitude', isActive: true } });
    const technicalCount = await BankQuestion.count({ where: { category: 'technical', isActive: true } });
    
    // Get coding problems count
    const codingCount = await CodingProblem.count({ where: { isActive: true } });

    const testCards = [
      {
        id: 'aptitude-test',
        title: 'Aptitude Test',
        description: 'Test your logical reasoning, quantitative aptitude, and analytical skills',
        type: 'aptitude',
        questionsCount: aptitudeCount,
        estimatedDuration: Math.max(10, aptitudeCount), // 1 minute per question, minimum 10 minutes
        difficulty: 'mixed',
        topics: ['Arithmetic', 'Percentage', 'Average', 'Ratio & Proportion', 'Simple Interest', 'Speed & Distance', 'Profit & Loss', 'Time & Work', 'Number Series', 'Probability'],
        icon: 'calculator',
        color: 'blue',
        isAvailable: aptitudeCount > 0
      },
      {
        id: 'technical-test',
        title: 'Technical Test', 
        description: 'Assess your technical knowledge in programming and web technologies',
        type: 'technical',
        questionsCount: technicalCount,
        estimatedDuration: Math.max(15, technicalCount), // 1 minute per question, minimum 15 minutes
        difficulty: 'mixed',
        topics: ['HTML', 'CSS', 'JavaScript', 'Web Development'],
        icon: 'code',
        color: 'green', 
        isAvailable: technicalCount > 0
      },
      {
        id: 'coding-test',
        title: 'Coding Test',
        description: 'Solve programming challenges and demonstrate your coding skills',
        type: 'coding',
        questionsCount: codingCount,
        estimatedDuration: codingCount > 0 ? codingCount * 30 : 30, // 30 minutes per problem
        difficulty: 'mixed',
        topics: ['Algorithms', 'Data Structures', 'Problem Solving'],
        icon: 'terminal',
        color: 'purple',
        isAvailable: codingCount > 0
      }
    ];

    res.json({ 
      success: true, 
      data: {
        testCards,
        summary: {
          totalAptitudeQuestions: aptitudeCount,
          totalTechnicalQuestions: technicalCount,
          totalCodingProblems: codingCount,
          lastUpdated: new Date().toISOString()
        }
      }
    });
  } catch (e) {
    console.error('test-cards error:', e);
    res.status(500).json({ success:false, message:'Server error' });
  }
});

// DEV-ONLY: reset current student's attempt for a given exam
router.post('/reset-attempt', auth, async (req, res) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({ success: false, message: 'Not allowed in production' });
    }
    if (req.user.userType !== 'student') {
      return res.status(403).json({ success:false, message:'Student access required' });
    }
    const { examId } = req.body || {};
    if (!examId) {
      return res.status(400).json({ success:false, message:'examId is required' });
    }
    // Delete results then sessions for this student/exam
    await ExamResult.destroy({ where: { examId, studentId: req.user.id } });
    await ExamSession.destroy({ where: { examId, studentId: req.user.id } });
    return res.json({ success:true, message:'Attempt reset' });
  } catch (e) {
    console.error('reset-attempt error:', e);
    res.status(500).json({ success:false, message:'Server error' });
  }
});

// Performance summary for student
router.get('/summary', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'student') return res.status(403).json({ success:false, message:'Student access required' });

    const range = String(req.query.range || 'this-week').toLowerCase();
    const today = new Date();

    const startOfMonday = (d) => {
      const date = new Date(d);
      const day = date.getDay();
      const diff = (day === 0 ? -6 : 1 - day);
      date.setDate(date.getDate() + diff);
      date.setHours(0,0,0,0);
      return date;
    };

    let start, end;
    if (range === 'this-week') {
      start = startOfMonday(today);
      end = new Date(start); end.setDate(start.getDate()+6); end.setHours(23,59,59,999);
    } else if (range === 'last-week') {
      end = new Date(startOfMonday(today)); end.setDate(end.getDate()-1); end.setHours(23,59,59,999);
      start = new Date(end); start.setDate(end.getDate()-6); start.setHours(0,0,0,0);
    } else { // 'month' or default
      end = new Date(); end.setHours(23,59,59,999);
      start = new Date(); start.setDate(start.getDate()-30); start.setHours(0,0,0,0);
    }

    // Results in range (weekly exams via ExamResult)
    let results = await ExamResult.findAll({
      where: {
        studentId: req.user.id,
        createdAt: { [Op.between]: [start, end] },
        isActive: true,
      },
      include: [{ model: Exam, as: 'exam', attributes: ['id','title','subject','department','year','semester','duration'] }],
      order: [['createdAt','DESC']]
    });

    // Restrict to placement subject
    results = results.filter(r => r.exam?.subject === 'Placement');

    // Quick placement results (MCQ + coding) from PlacementResult
    let quickResults = [];
    try {
      quickResults = await PlacementResult.findAll({
        where: {
          studentId: req.user.id,
          createdAt: { [Op.between]: [start, end] },
          isActive: true,
        },
        order: [['createdAt','DESC']]
      });
    } catch (e) {
      // ignore if table missing
      if (!(e && e.original && e.original.code === 'ER_NO_SUCH_TABLE')) {
        console.warn('summary quickResults error:', e.message);
      }
    }

    // Pending this week
    const weekStart = startOfMonday(today);
    const weekEnd = new Date(weekStart); weekEnd.setDate(weekStart.getDate()+6);
    const weekly = await WeeklyTest.findOne({ where: { isActive: true, weekStart: { [Op.lte]: `${weekStart.getFullYear()}-${String(weekStart.getMonth()+1).padStart(2,'0')}-${String(weekStart.getDate()).padStart(2,'0')}` }, weekEnd: { [Op.gte]: `${weekEnd.getFullYear()}-${String(weekEnd.getMonth()+1).padStart(2,'0')}-${String(weekEnd.getDate()).padStart(2,'0')}` } } });

    let pendingExamIds = [];
    let givenCount = results.length;

    if (weekly) {
      const weeklyIds = [weekly.aptitudeExamId, weekly.technicalExamId].filter(Boolean);
      const doneWeekly = await ExamResult.findAll({ where: { studentId: req.user.id, examId: weeklyIds, isActive: true } });
      const doneIds = new Set(doneWeekly.map(r => r.examId));
      pendingExamIds = weeklyIds.filter(id => !doneIds.has(id));

      // For this-week range, override givenCount to only weekly exams
      if (range === 'this-week') {
        givenCount = doneWeekly.length;
        results = results.filter(r => weeklyIds.includes(r.examId));
      }
    }

    const data = {
      range: { start, end },
      givenCount,
      quickGivenCount: Array.isArray(quickResults) ? quickResults.length : 0,
      pendingThisWeekCount: pendingExamIds.length,
      pendingExamIds,
      results: results.map(r => ({
        id: r.id,
        examId: r.examId,
        examTitle: r.exam?.title,
        totalMarks: r.totalMarks,
        obtainedMarks: r.obtainedMarks,
        percentage: (r.percentage && Number(r.percentage) > 0)
          ? Number(r.percentage)
          : (Number(r.totalMarks) > 0 ? (Number(r.obtainedMarks) / Number(r.totalMarks)) * 100 : 0),
        passed: r.passed,
        createdAt: r.createdAt,
      })),
      quickResults: (quickResults || []).map(q => ({
        id: q.id,
        type: q.testType,
        title: q.testType === 'coding' ? 'Quick Coding' : 'Quick MCQ',
        score: q.score,
        total: q.total,
        percentage: Number(q.percentage || 0),
        status: q.status,
        createdAt: q.createdAt,
      }))
    };

    res.json({ success:true, data });
  } catch (e) {
    console.error('summary error:', e);
    res.status(500).json({ success:false, message:'Server error' });
  }
});

// Submit coding solution (Student)
router.post('/coding/submit', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'student') return res.status(403).json({ success:false, message:'Student access required' });

    const { problemId, language = 'javascript', code } = req.body || {};
    if (!problemId || !code) {
      return res.status(400).json({ success:false, message:'problemId and code are required' });
    }

    await ensurePlacementTables();
    const { CodingProblem, CodingSubmission } = require('../models');

    const problem = await CodingProblem.findByPk(problemId);
    if (!problem || !problem.isActive) {
      return res.status(404).json({ success:false, message:'Coding problem not found' });
    }

    const allowed = Array.isArray(problem.allowedLanguages) ? problem.allowedLanguages : ['javascript'];
    if (!allowed.map(String).map(s => s.toLowerCase()).includes(String(language).toLowerCase())) {
      return res.status(400).json({ success:false, message:`Language not allowed. Allowed: ${allowed.join(', ')}` });
    }

    const tests = Array.isArray(problem.inlineTests) ? problem.inlineTests : [];
    if (!tests.length) {
      return res.status(400).json({ success:false, message:'Problem has no test cases configured' });
    }

    let runResult;
    let status = 'failed';
    let score = 0;
    let time = null;
    let testResults = [];
    let percentage = 0;

    if (String(language).toLowerCase() === 'javascript' || String(language).toLowerCase() === 'js') {
      const { runJs } = require('../services/codeRunner');
      runResult = await runJs({ code, tests, timeLimitMs: 3000 });
      testResults = runResult.results;
      time = runResult.timeMs;

      if (runResult.error) {
        status = runResult.error === 'compilation-error' ? 'compilation-error' : (runResult.error === 'time-limit' ? 'time-limit' : 'failed');
        score = 0;
      } else {
        score = runResult.passed;
        status = runResult.passed === runResult.total ? 'accepted' : 'wrong-answer';
        percentage = runResult.total > 0 ? (runResult.passed / runResult.total) * 100 : 0;
      }
    } else {
      return res.status(400).json({ success:false, message:'Only JavaScript is supported currently' });
    }

    const submission = await CodingSubmission.create({
      problemId,
      studentId: req.user.id,
      language: String(language).toLowerCase(),
      code,
      status,
      score,
      time,
      memory: null,
      testResults,
    });

    return res.status(201).json({
      success: true,
      message: 'Submission evaluated',
      data: {
        submissionId: submission.id,
        status,
        passed: score,
        total: tests.length,
        percentage: percentage,
        timeMs: time,
        results: testResults,
      }
    });
  } catch (e) {
    console.error('coding submit error:', e);
    res.status(500).json({ success:false, message:'Server error' });
  }
});

// List recent coding submissions for the current student (optional)
router.get('/coding/submissions', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'student') return res.status(403).json({ success:false, message:'Student access required' });
    const { CodingSubmission, CodingProblem } = require('../models');
    const list = await CodingSubmission.findAll({
      where: { studentId: req.user.id },
      include: [{ model: CodingProblem, as: 'problem', attributes: ['id','title','difficulty'] }],
      order: [['createdAt','DESC']],
      limit: 20
    });
    res.json({ success:true, data: list });
  } catch (e) {
    console.error('coding submissions list error:', e);
    res.status(500).json({ success:false, message:'Server error' });
  }
});

// Admin: consolidated student performance (weekly + quick), with skills
router.get('/admin/performance', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'admin') return res.status(403).json({ success:false, message:'Admin access required' });

    const limit = Math.min(parseInt(req.query.limit || '100', 10), 500);
    const offset = Math.max(parseInt(req.query.offset || '0', 10), 0);
    const departmentId = req.query.departmentId ? parseInt(req.query.departmentId, 10) : null;
    const departmentName = req.query.department ? String(req.query.department).trim() : null;
    const skills = req.query.skills ? String(req.query.skills).split(',').map(s => s.trim()).filter(Boolean) : [];
    const year = req.query.year ? parseInt(req.query.year, 10) : null;

    const where = { userType: 'student', isActive: true };
    if (departmentId) where.departmentId = departmentId;
if (departmentName) where.department = { [Op.like]: `%${departmentName}%` };
    if (year) where.year = year;

    // Skills filter using JSONB array contains
    if (skills.length > 0) {
      where[Op.and] = skills.map(skill => {
        const esc = skill.replace(/"/g, '\\"');
        return literal(`(skills @> '"${esc}"' OR skills::text ILIKE '%"name":"${esc}"%')`);
      });
    }

    const students = await User.findAll({
      where,
      attributes: ['id','firstName','lastName','departmentId','department','year','skills'],
      limit,
      offset,
      order: [['id','ASC']]
    });

    const ids = students.map(s => s.id);

    // Weekly (ExamResult restricted to Placement exams)
    let weekly = [];
    if (ids.length) {
      weekly = await ExamResult.findAll({
        where: { isActive: true, studentId: ids },
        include: [{ model: Exam, as: 'exam', attributes: [], where: { subject: 'Placement' } }],
        attributes: [
          'studentId',
          [fn('AVG', col('percentage')), 'avgWeekly'],
          [fn('COUNT', col('ExamResult.id')), 'weeklyAttempts'],
          [fn('MAX', col('ExamResult.created_at')), 'lastWeeklyAt']
        ],
        group: ['studentId'],
        raw: true
      });
    }

    // Quick (PlacementResult)
    let quick = [];
    if (ids.length) {
      quick = await PlacementResult.findAll({
        where: { isActive: true, studentId: ids },
        attributes: [
          'studentId',
          [fn('AVG', col('percentage')), 'avgQuick'],
          [fn('COUNT', col('PlacementResult.id')), 'quickAttempts'],
          [fn('MAX', col('PlacementResult.created_at')), 'lastQuickAt']
        ],
        group: ['studentId'],
        raw: true
      });
    }

    const wMap = new Map(weekly.map(r => [r.studentId, r]));
    const qMap = new Map(quick.map(r => [r.studentId, r]));

    const data = students.map(s => {
      const w = wMap.get(s.id) || {};
      const q = qMap.get(s.id) || {};
      const avgWeekly = Number(w.avgWeekly || 0);
      const avgQuick = Number(q.avgQuick || 0);
      // Combined simple average if both exist, else whichever exists
      const combinedAvg = (w.avgWeekly && q.avgQuick)
        ? (avgWeekly + avgQuick) / 2
        : (w.avgWeekly ? avgWeekly : avgQuick);

      return {
        studentId: s.id,
        name: `${s.firstName || ''} ${s.lastName || ''}`.trim() || `Student #${s.id}`,
        department: s.department || null,
        departmentId: s.departmentId || null,
        year: s.year || null,
        skills: s.skills || [],
        weekly: {
          avgPercentage: avgWeekly,
          attempts: Number(w.weeklyAttempts || 0),
          lastAt: w.lastWeeklyAt || null
        },
        quick: {
          avgPercentage: avgQuick,
          attempts: Number(q.quickAttempts || 0),
          lastAt: q.lastQuickAt || null
        },
        combinedAvg
      };
    });

    res.json({ success:true, data, meta: { limit, offset, count: data.length } });
  } catch (e) {
    console.error('admin performance error:', e);
    res.status(500).json({ success:false, message:'Server error' });
  }
});

// Admin: export filtered students (CSV) with requested columns
router.get('/admin/performance/export', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'admin') return res.status(403).json({ success:false, message:'Admin access required' });

    const departmentId = req.query.departmentId ? parseInt(req.query.departmentId, 10) : null;
    const departmentName = req.query.department ? String(req.query.department).trim() : null;
    const skills = req.query.skills ? String(req.query.skills).split(',').map(s => s.trim()).filter(Boolean) : [];
    const year = req.query.year ? parseInt(req.query.year, 10) : null;

    const where = { userType: 'student', isActive: true };
    if (departmentId) where.departmentId = departmentId;
    if (departmentName) where.department = { [Op.like]: `%${departmentName}%` };
    if (year) where.year = year;
    if (skills.length > 0) {
      where[Op.and] = skills.map(skill => {
        const esc = skill.replace(/"/g, '\\"');
        return literal(`(skills @> '"${esc}"' OR skills::text ILIKE '%"name":"${esc}"%')`);
      });
    }

    const students = await User.findAll({
      where,
      attributes: ['firstName','lastName','department','year','personalNumber','email'],
      order: [['id','ASC']],
      raw: true
    });

    const headers = ['Full Name','Department','Year','Contact Detail','Personal Email'];
    const csvRows = [headers.join(',')];

    const esc = (v) => {
      if (v === null || v === undefined) return '';
      const s = String(v);
      if (s.includes(',') || s.includes('"') || s.includes('\n')) {
        return '"' + s.replace(/"/g, '""') + '"';
      }
      return s;
    };

    for (const s of students) {
      const fullName = `${s.firstName || ''} ${s.lastName || ''}`.trim();
      csvRows.push([
        esc(fullName),
        esc(s.department || ''),
        esc(s.year || ''),
        esc(s.personalNumber || ''),
        esc(s.email || '')
      ].join(','));
    }

    const csv = csvRows.join('\n');
    const filename = `performance_filtered_${new Date().toISOString().slice(0,10)}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.status(200).send(csv);
  } catch (e) {
    console.error('admin performance export error:', e);
    res.status(500).json({ success:false, message:'Server error' });
  }
});

// Student: update skills
router.put('/me/skills', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'student') return res.status(403).json({ success:false, message:'Student access required' });
    let { skills } = req.body || {};
    if (!Array.isArray(skills)) {
      return res.status(400).json({ success:false, message:'skills must be an array of strings' });
    }
    skills = skills.map(s => String(s).trim()).filter(Boolean);
    await User.update({ skills }, { where: { id: req.user.id } });
    return res.json({ success:true, message:'Skills updated', data: { skills } });
  } catch (e) {
    console.error('update skills error:', e);
    res.status(500).json({ success:false, message:'Server error' });
  }
});

// Leaderboard: top performers in placement tests
router.get('/leaderboard', auth, async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success:false, message:'Unauthorized' });

    // Params
    const scope = String(req.query.scope || 'department').toLowerCase(); // department | university | global
    const range = String(req.query.range || '30d').toLowerCase(); // this-week | 30d | all
    const limit = Math.min(parseInt(req.query.limit || '10', 10), 50);
    const year = req.query.year ? parseInt(req.query.year, 10) : null;

    // Date filter
    let dateWhere = {};
    const now = new Date();
    if (range === 'this-week') {
      const start = startOfMonday(now);
      const end = new Date(start); end.setDate(start.getDate()+6); end.setHours(23,59,59,999);
      dateWhere = { [Op.between]: [start, end] };
    } else if (range === '30d') {
      const start = new Date(); start.setDate(start.getDate()-30);
      dateWhere = { [Op.gte]: start };
    } // else 'all' => no dateWhere

    // Scope filter on students
    const studentWhere = { userType: 'student', isActive: true };
    if (scope === 'department' && user.departmentId) studentWhere.departmentId = user.departmentId;
    if (scope === 'university' && user.universityId) studentWhere.universityId = user.universityId;
    if (year) studentWhere.year = year;

    const rows = await ExamResult.findAll({
      where: { isActive: true, ...(Object.keys(dateWhere).length ? { createdAt: dateWhere } : {}) },
      include: [
        { model: Exam, as: 'exam', attributes: [], where: { subject: 'Placement' } },
        { model: User, as: 'student', attributes: [], where: studentWhere }
      ],
      attributes: [
        'studentId',
        [fn('AVG', col('percentage')), 'avgPercentage'],
        [fn('COUNT', col('ExamResult.id')), 'attempts']
      ],
      group: ['studentId'],
      order: [[literal('avgPercentage'), 'DESC'], [literal('attempts'), 'DESC']],
      limit,
      raw: true
    });

    const ids = rows.map(r => r.studentId);
    const users = ids.length ? await User.findAll({ where: { id: ids }, attributes: ['id','firstName','lastName','departmentId','year'] }) : [];
    const map = new Map(users.map(u => [u.id, u]));

    const data = rows.map(r => {
      const u = map.get(r.studentId);
      return {
        studentId: r.studentId,
        name: u ? `${u.firstName || ''} ${u.lastName || ''}`.trim() : `Student #${r.studentId}`,
        departmentId: u?.departmentId || null,
        year: u?.year || null,
        avgPercentage: Number(r.avgPercentage || 0),
        attempts: Number(r.attempts || 0)
      };
    });

    res.json({ success:true, data, scope, range });
  } catch (e) {
    console.error('leaderboard error:', e);
    res.status(500).json({ success:false, message:'Server error' });
  }
});

// Dev-only lightweight coding IDE page (same-origin) for quick testing
router.get('/coding/dev-ide', (req, res) => {
  const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Coding IDE (Dev)</title>
<style>body{font-family:system-ui,Arial,sans-serif;margin:20px} textarea{width:100%;height:220px} input,select,button{margin:6px 0;padding:8px} pre{background:#f8fafc;border:1px solid #e5e7eb;padding:10px;border-radius:6px;white-space:pre-wrap}</style>
</head><body>
<h2>Placement Coding IDE (Dev)</h2>
<p>Token is read from localStorage.authToken (same origin). Use only in local/dev.</p>
<label>Problem ID: <input id="pid" type="number" placeholder="e.g., 3"></label>
<br/>
<label>Language: <select id="lang"><option value="javascript">JavaScript</option></select></label>
<br/>
<textarea id="code">function solve(input){
  // input is the test input object for each case
  return 0;
}
</textarea>
<br/>
<button id="run">Submit</button>
<pre id="out"></pre>
<script>
  const out = document.getElementById('out');
  document.getElementById('run').onclick = async () => {
    try {
      const token = localStorage.getItem('authToken');
      if (!token) { out.textContent = 'Not logged in. Please log in in the main app.'; return; }
      const problemId = Number(document.getElementById('pid').value || 0);
      const language = document.getElementById('lang').value;
      const code = document.getElementById('code').value;
      if (!problemId) { out.textContent = 'Enter a valid Problem ID'; return; }
      const resp = await fetch('/api/placement-tests/coding/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
        body: JSON.stringify({ problemId, language, code })
      });
      const data = await resp.json();
      out.textContent = JSON.stringify(data, null, 2);
    } catch (e) {
      out.textContent = 'Error: ' + (e && e.message || e);
    }
  };
</script>
</body></html>`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(html);
});

// Admin: upload/replace latest MCQ bank
router.post('/questions/upload', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'admin') return res.status(403).json({ success:false, message:'Admin access required' });
    const { questions } = req.body || {};
    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ success:false, message:'questions array is required' });
    }

    // Validate minimal fields
    for (const [i, q] of questions.entries()) {
      if (!q || !q.category || !q.questionText || !Array.isArray(q.options) || typeof q.correctAnswer === 'undefined') {
        return res.status(400).json({ success:false, message:`Invalid question at index ${i}` });
      }
    }

    await ensurePlacementTables();

    // Replace existing
    await BankQuestion.destroy({ where: {} });

    // Normalize and insert
    const payload = questions.map(q => ({
      category: String(q.category).toLowerCase() === 'technical' ? 'technical' : 'aptitude',
      topic: q.topic || null,
      tags: q.tags || null,
      difficulty: q.difficulty && ['easy','medium','hard'].includes(String(q.difficulty).toLowerCase()) ? String(q.difficulty).toLowerCase() : 'medium',
      questionText: q.questionText,
      options: q.options,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation || null,
      isActive: true
    }));

    const inserted = await BankQuestion.bulkCreate(payload);

    // Broadcast realtime update to connected students via SSE
    try {
      sseBroadcast({ type: 'mcq-bank-updated', count: inserted.length, at: new Date().toISOString() });
    } catch (_) {}

    return res.status(201).json({ success:true, message:'Question bank replaced', data: { count: inserted.length } });
  } catch (e) {
    console.error('questions/upload error:', e);
    res.status(500).json({ success:false, message:'Server error' });
  }
});

// Student: fetch latest MCQ questions (lightweight)
router.get('/questions/latest', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'student') return res.status(403).json({ success:false, message:'Student access required' });
    await ensurePlacementTables();
    const list = await BankQuestion.findAll({ where: { isActive: true }, order: [['id','ASC']] });
    const data = list.map(q => ({ id: q.id, category: q.category, questionText: q.questionText, options: q.options, difficulty: q.difficulty, tags: q.tags || [] }));
    res.json({ success:true, data });
  } catch (e) {
    console.error('questions/latest error:', e);
    res.status(500).json({ success:false, message:'Server error' });
  }
});

// Student: fetch aptitude questions only
router.get('/questions/aptitude', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'student') return res.status(403).json({ success:false, message:'Student access required' });
    await ensurePlacementTables();
    const list = await BankQuestion.findAll({ 
      where: { category: 'aptitude', isActive: true }, 
      order: [['id','ASC']] 
    });
    const data = list.map(q => ({ 
      id: q.id, 
      category: q.category, 
      topic: q.topic,
      tags: q.tags || [],
      difficulty: q.difficulty,
      questionText: q.questionText, 
      options: q.options, 
      correctAnswer: q.correctAnswer,
      explanation: q.explanation
    }));
    res.json({ success:true, data });
  } catch (e) {
    console.error('questions/aptitude error:', e);
    res.status(500).json({ success:false, message:'Server error' });
  }
});

// Student: fetch technical questions only
router.get('/questions/technical', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'student') return res.status(403).json({ success:false, message:'Student access required' });
    await ensurePlacementTables();
    const list = await BankQuestion.findAll({ 
      where: { category: 'technical', isActive: true }, 
      order: [['id','ASC']] 
    });
    const data = list.map(q => ({ 
      id: q.id, 
      category: q.category, 
      topic: q.topic,
      tags: q.tags || [],
      difficulty: q.difficulty,
      questionText: q.questionText, 
      options: q.options, 
      correctAnswer: q.correctAnswer,
      explanation: q.explanation
    }));
    res.json({ success:true, data });
  } catch (e) {
    console.error('questions/technical error:', e);
    res.status(500).json({ success:false, message:'Server error' });
  }
});

// Student: submit MCQ answers and store result separately
router.post('/mcq/submit', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'student') return res.status(403).json({ success:false, message:'Student access required' });
    const { answers, versionTag = 'latest' } = req.body || {};
    if (!Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ success:false, message:'answers array is required' });
    }

    const ids = answers.map(a => a.id).filter(Boolean);
    const qs = await BankQuestion.findAll({ where: { id: ids, isActive: true } });
    const byId = new Map(qs.map(q => [q.id, q]));

    let total = answers.length;
    let score = 0;
    const details = [];

    for (const a of answers) {
      const q = byId.get(a.id);
      if (!q) { details.push({ id: a.id, correct: false, skipped: true }); continue; }
      const correct = String((a.answer ?? '')).trim() === String(q.correctAnswer ?? '').trim();
      if (correct) score += 1;
      details.push({ id: q.id, questionText: q.questionText, correct, given: a.answer, expected: q.correctAnswer, explanation: q.explanation || null });
    }

    const percentage = total > 0 ? (score / total) * 100 : 0;

    const pr = await PlacementResult.create({
      studentId: req.user.id,
      testType: 'mcq',
      score,
      total,
      percentage,
      status: 'submitted',
      versionTag,
      details: JSON.stringify(details),
    });

    return res.status(201).json({ success:true, message:'MCQ scored', data: { score, total, percentage, resultId: pr.id, breakdown: details } });
  } catch (e) {
    console.error('mcq/submit error:', e);
    res.status(500).json({ success:false, message:'Server error' });
  }
});

// Coding: run single execution via Judge0 (fallback to local JS when not configured)
router.post('/coding/run', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'student') return res.status(403).json({ success:false, message:'Student access required' });
    const { code, language = 'javascript', stdin = '' } = req.body || {};
    if (!code) return res.status(400).json({ success:false, message:'code is required' });

    const { submitAndWait } = require('../services/judge0Service');

    // Try Judge0 first
    const j0 = await submitAndWait({ source: code, language, stdin });
    if (j0.ok) {
      const d = j0.data || {};
      return res.json({ success:true, data: {
        status: d.status, stdout: d.stdout || '', stderr: d.stderr || '', compile_output: d.compile_output || '', time: d.time, memory: d.memory
      }});
    }

    // Fallback to local JS only
    if (String(language).toLowerCase() === 'javascript' || String(language).toLowerCase() === 'js') {
      const { runJs } = require('../services/codeRunner');
      const tests = [{ input: String(stdin), output: null }];
      const run = await runJs({ code, tests, timeLimitMs: 3000 });
      const out = (run.results && run.results[0]) || {};
      return res.json({ success:true, data: { status: { id: run.error ? 4 : 3, description: run.error || 'Accepted' }, stdout: String(out.actual ?? ''), stderr: out.error || '', compile_output: '', time: run.timeMs, memory: null } });
    }

    return res.status(400).json({ success:false, message: j0.error || 'Judge0 not configured and language not supported locally' });
  } catch (e) {
    console.error('coding/run error:', e);
    res.status(500).json({ success:false, message:'Server error' });
  }
});

// Update coding submit: use Judge0 for multi-language, fallback to local JS
// Existing handler stays but enhanced below

router.post('/coding/submit-judge0', auth, async (req, res) => {
  try {
    if (req.user.userType !== 'student') return res.status(403).json({ success:false, message:'Student access required' });

    const { problemId, language = 'javascript', code } = req.body || {};
    if (!problemId || !code) {
      return res.status(400).json({ success:false, message:'problemId and code are required' });
    }

    await ensurePlacementTables();

    const problem = await CodingProblem.findByPk(problemId, { include: [{ model: CodingTestCase, as: 'testCases' }] });
    if (!problem || !problem.isActive) {
      return res.status(404).json({ success:false, message:'Coding problem not found' });
    }

    const allowed = Array.isArray(problem.allowedLanguages) ? problem.allowedLanguages : ['javascript'];
    if (!allowed.map(String).map(s => s.toLowerCase()).includes(String(language).toLowerCase())) {
      return res.status(400).json({ success:false, message:`Language not allowed. Allowed: ${allowed.join(', ')}` });
    }

    const tcs = Array.isArray(problem.testCases) ? problem.testCases : [];
    if (!tcs.length) {
      return res.status(400).json({ success:false, message:'Problem has no test cases configured' });
    }

    let passed = 0;
    const results = [];
    let status = 'failed';

    const lang = String(language).toLowerCase();

    if (lang === 'javascript' || lang === 'js') {
      // Local fallback
      const { runJs } = require('../services/codeRunner');
      const tests = tcs.map(tc => ({ input: String(tc.input ?? ''), output: String(tc.output ?? '') }));
      const run = await runJs({ code, tests, timeLimitMs: 3000 });
      passed = run.passed;
      status = run.error ? (run.error === 'compilation-error' ? 'compilation-error' : (run.error === 'time-limit' ? 'time-limit' : 'failed')) : (passed === tests.length ? 'accepted' : 'wrong-answer');
      for (const r of run.results || []) {
        results.push({ input: r.input, expected: r.expected, actual: r.actual, passed: r.passed, timeMs: r.timeMs, error: r.error || null });
      }
    } else {
      // Judge0 for other languages
      const { submitAndWait } = require('../services/judge0Service');
      for (const tc of tcs) {
        const r = await submitAndWait({ source: code, language: lang, stdin: String(tc.input ?? ''), expectedOutput: String(tc.output ?? '') });
        if (r.ok && r.data) {
          const d = r.data;
          const sId = d.status && d.status.id;
          const ok = sId === 3 && String((d.stdout || '').trim()) === String((tc.output || '').trim());
          passed += ok ? 1 : 0;
          results.push({ input: tc.input, expected: tc.output, actual: d.stdout || '', passed: ok, status: d.status, compile_output: d.compile_output || '', stderr: d.stderr || '' });
        } else {
          results.push({ input: tc.input, expected: tc.output, error: r.error || 'Judge0 error', passed: false });
        }
      }
      status = passed === tcs.length ? 'accepted' : 'wrong-answer';
    }

    const percentage = tcs.length > 0 ? (passed / tcs.length) * 100 : 0;

    // Save CodingSubmission and PlacementResult
    const { CodingSubmission } = require('../models');
    const submission = await CodingSubmission.create({ problemId, studentId: req.user.id, language: lang, code, status, score: passed, time: null, memory: null, testResults: results });

    const pr = await PlacementResult.create({
      studentId: req.user.id,
      testType: 'coding',
      problemId,
      language: lang,
      status,
      score: passed,
      total: tcs.length,
      percentage,
      details: JSON.stringify(results),
      versionTag: 'latest'
    });

    return res.status(201).json({ success:true, message:'Submission evaluated', data: {
      submissionId: submission.id,
      status,
      passed,
      total: tcs.length,
      percentage,
      results,
      placementResultId: pr.id
    }});
  } catch (e) {
    console.error('coding submit-judge0 error:', e);
    res.status(500).json({ success:false, message:'Server error' });
  }
});

module.exports = router;
