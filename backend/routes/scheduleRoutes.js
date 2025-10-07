const express = require('express');
const { getTodayClasses, getWeekSchedule, getSubjects } = require('../controllers/scheduleController');
const { authenticateToken } = require('../middleware/security');
const router = express.Router();

// Get today's classes for logged-in student
router.get('/today', authenticateToken, getTodayClasses);

// Get full week schedule for logged-in student
router.get('/week', authenticateToken, getWeekSchedule);

// Get subjects by department and year
router.get('/subjects', authenticateToken, getSubjects);

module.exports = router;
