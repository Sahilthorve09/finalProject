const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Grade = sequelize.define('Grade', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  enrollmentId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'enrollments',
      key: 'id'
    },
    comment: 'Reference to Enrollment'
  },
  courseId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'courses',
      key: 'id'
    },
    comment: 'Reference to Course'
  },
  studentId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'Reference to Student'
  },
  assessmentType: {
    type: DataTypes.ENUM('quiz', 'assignment', 'midterm', 'final', 'project', 'presentation', 'lab', 'other'),
    allowNull: false,
    comment: 'Type of assessment'
  },
  assessmentName: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'Name or title of the assessment'
  },
  maxMarks: {
    type: DataTypes.DECIMAL(6, 2),
    allowNull: false,
    comment: 'Maximum possible marks'
  },
  obtainedMarks: {
    type: DataTypes.DECIMAL(6, 2),
    allowNull: false,
    comment: 'Marks obtained by student'
  },
  percentage: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: true,
    comment: 'Percentage calculated from marks'
  },
  grade: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Letter grade (A+, A, B+, etc.)'
  },
  gradePoints: {
    type: DataTypes.DECIMAL(3, 2),
    allowNull: true,
    comment: 'Grade points (e.g., 9.5 out of 10)'
  },
  weightage: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: true,
    defaultValue: 100,
    comment: 'Weightage of this assessment in final grade'
  },
  assessmentDate: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Date when assessment was conducted'
  },
  submissionDate: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Date when student submitted'
  },
  gradedDate: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Date when assessment was graded'
  },
  gradedBy: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'Faculty who graded the assessment'
  },
  feedback: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Feedback from faculty'
  },
  isPublished: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Whether grade is published to student'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Whether grade record is active'
  }
}, {
  indexes: [
    {
      fields: ['enrollment_id', 'assessment_type']
    },
    {
      fields: ['student_id', 'course_id']
    },
    {
      fields: ['course_id', 'assessment_date']
    },
    {
      fields: ['graded_by', 'graded_date']
    }
  ]
});

// Hook to calculate percentage automatically
Grade.addHook('beforeSave', (grade) => {
  if (grade.maxMarks && grade.obtainedMarks) {
    grade.percentage = ((grade.obtainedMarks / grade.maxMarks) * 100).toFixed(2);
  }
});

module.exports = Grade;
