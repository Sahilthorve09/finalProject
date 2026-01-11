const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Backlog = sequelize.define('Backlog', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  studentId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'student_id',
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'Reference to student who has the backlog'
  },
  subjectId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'subject_id',
    references: {
      model: 'subjects',
      key: 'id'
    },
    comment: 'Reference to the subject with backlog'
  },
  componentsFailed: {
    type: DataTypes.JSONB,
    allowNull: false,
    field: 'components_failed',
    comment: 'Array of failed components: ["theory", "practical", "termwork"]'
  },
  creditsLost: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'credits_lost',
    comment: 'Sum of credits for failed components'
  },
  firstFailedSemester: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'first_failed_semester',
    validate: {
      min: 1,
      max: 8
    },
    comment: 'Semester when student first failed this subject'
  },
  currentStatus: {
    type: DataTypes.ENUM('open', 'cleared', 'deadline_missed'),
    allowNull: false,
    defaultValue: 'open',
    field: 'current_status',
    comment: 'Current status of the backlog'
  },
  attempts: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1,
    comment: 'Number of attempts made to clear this backlog'
  },
  deadlineSemester: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'deadline_semester',
    validate: {
      min: 1,
      max: 8
    },
    comment: 'Semester by which this backlog must be cleared'
  },
  lastAttemptSemester: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'last_attempt_semester',
    validate: {
      min: 1,
      max: 8
    },
    comment: 'Last semester when student attempted to clear this backlog'
  },
  clearedAt: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'cleared_at',
    comment: 'Timestamp when backlog was cleared'
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Additional notes about the backlog'
  },
  metadata: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Additional metadata for the backlog'
  }
}, {
  tableName: 'backlogs',
  timestamps: true,
  indexes: [
    {
      fields: ['student_id']
    },
    {
      fields: ['subject_id']
    },
    {
      fields: ['current_status']
    },
    {
      fields: ['deadline_semester']
    },
    {
      fields: ['first_failed_semester']
    },
    {
      // Unique constraint: one open backlog per student-subject combination
      unique: true,
      fields: ['student_id', 'subject_id'],
      where: {
        current_status: 'open'
      }
    }
  ]
});

// Instance methods
Backlog.prototype.isDeadlineMissed = function(currentSemester) {
  return this.currentStatus === 'open' && currentSemester > this.deadlineSemester;
};

Backlog.prototype.canAttempt = function(currentSemester, maxAttempts = 3) {
  return this.currentStatus === 'open' && 
         currentSemester <= this.deadlineSemester && 
         this.attempts < maxAttempts;
};

Backlog.prototype.getRemainingAttempts = function(maxAttempts = 3) {
  return Math.max(0, maxAttempts - this.attempts);
};

Backlog.prototype.getCreditsAtStake = function() {
  return this.creditsLost;
};

Backlog.prototype.markCleared = async function() {
  return await this.update({
    currentStatus: 'cleared',
    clearedAt: new Date()
  });
};

Backlog.prototype.markDeadlineMissed = async function() {
  return await this.update({
    currentStatus: 'deadline_missed'
  });
};

Backlog.prototype.incrementAttempt = async function(semester) {
  return await this.update({
    attempts: this.attempts + 1,
    lastAttemptSemester: semester
  });
};

// Static methods
Backlog.findOpenBacklogs = async function(studentId, subjectId = null) {
  const where = {
    studentId: studentId,
    currentStatus: 'open'
  };
  
  if (subjectId) {
    where.subjectId = subjectId;
  }
  
  return await this.findAll({
    where,
    include: [{
      model: require('./Subject'),
      as: 'subject'
    }],
    order: [['deadlineSemester', 'ASC']]
  });
};

Backlog.findByDeadline = async function(studentId, maxDeadlineSemester) {
  return await this.findAll({
    where: {
      studentId: studentId,
      currentStatus: 'open',
      deadlineSemester: {
        [sequelize.Sequelize.Op.lte]: maxDeadlineSemester
      }
    },
    include: [{
      model: require('./Subject'),
      as: 'subject'
    }],
    order: [['deadlineSemester', 'ASC']]
  });
};

Backlog.getBacklogSummary = async function(studentId) {
  const backlogs = await this.findAll({
    where: { studentId },
    include: [{
      model: require('./Subject'),
      as: 'subject'
    }]
  });

  const summary = {
    total: backlogs.length,
    open: backlogs.filter(b => b.currentStatus === 'open').length,
    cleared: backlogs.filter(b => b.currentStatus === 'cleared').length,
    deadlineMissed: backlogs.filter(b => b.currentStatus === 'deadline_missed').length,
    totalCreditsAtStake: backlogs
      .filter(b => b.currentStatus === 'open')
      .reduce((sum, b) => sum + b.creditsLost, 0)
  };

  return {
    summary,
    backlogs
  };
};

module.exports = Backlog;
