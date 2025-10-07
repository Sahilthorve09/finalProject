const { Subject, Schedule } = require('../models');
const { Op } = require('sequelize');

// Get today's classes for a student
const getTodayClasses = async (req, res) => {
  try {
    const user = req.user;
    const today = new Date();
    const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const todayName = dayNames[today.getDay()];

    console.log(`Getting classes for ${user.department}, Year ${user.year}, Day: ${todayName}`);

    // Find subjects for the user's department and year
    const subjects = await Subject.findAll({
      where: {
        department: user.department,
        year: user.year,
        isActive: true
      },
      include: [{
        model: Schedule,
        as: 'schedules',
        where: {
          dayOfWeek: todayName,
          isActive: true
        },
        required: true // Inner join - only subjects with classes today
      }],
      order: [['schedules', 'startTime', 'ASC']]
    });

    // Format the response
    const todayClasses = subjects.map(subject => {
      const schedule = subject.schedules[0]; // Should only have one schedule per day
      return {
        id: subject.id,
        subject: subject.name,
        code: subject.code,
        credits: subject.credits,
        day: schedule.dayOfWeek,
        time: `${schedule.startTime} - ${schedule.endTime}`,
        startTime: schedule.startTime,
        endTime: schedule.endTime,
        room: schedule.room,
        teacher: schedule.teacher
      };
    });

    res.json({
      success: true,
      day: todayName,
      date: today.toDateString(),
      classes: todayClasses
    });

  } catch (error) {
    console.error('Error getting today classes:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get today\'s classes',
      details: error.message
    });
  }
};

// Get all classes for a student's week
const getWeekSchedule = async (req, res) => {
  try {
    const user = req.user;

    // Find all subjects for the user's department and year
    const subjects = await Subject.findAll({
      where: {
        department: user.department,
        year: user.year,
        isActive: true
      },
      include: [{
        model: Schedule,
        as: 'schedules',
        where: {
          isActive: true
        }
      }],
      order: [['schedules', 'dayOfWeek', 'ASC'], ['schedules', 'startTime', 'ASC']]
    });

    // Organize by day of week
    const weekSchedule = {
      monday: [],
      tuesday: [],
      wednesday: [],
      thursday: [],
      friday: [],
      saturday: [],
      sunday: []
    };

    subjects.forEach(subject => {
      subject.schedules.forEach(schedule => {
        weekSchedule[schedule.dayOfWeek].push({
          id: subject.id,
          subject: subject.name,
          code: subject.code,
          credits: subject.credits,
          time: `${schedule.startTime} - ${schedule.endTime}`,
          startTime: schedule.startTime,
          endTime: schedule.endTime,
          room: schedule.room,
          teacher: schedule.teacher
        });
      });
    });

    res.json({
      success: true,
      schedule: weekSchedule
    });

  } catch (error) {
    console.error('Error getting week schedule:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get week schedule',
      details: error.message
    });
  }
};

// Get all subjects for a department and year
const getSubjects = async (req, res) => {
  try {
    const { department, year } = req.query;

    const subjects = await Subject.findAll({
      where: {
        ...(department && { department }),
        ...(year && { year: parseInt(year) }),
        isActive: true
      },
      order: [['name', 'ASC']]
    });

    res.json({
      success: true,
      subjects
    });

  } catch (error) {
    console.error('Error getting subjects:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get subjects',
      details: error.message
    });
  }
};

module.exports = {
  getTodayClasses,
  getWeekSchedule,
  getSubjects
};
