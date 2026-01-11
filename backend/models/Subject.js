const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Subject = sequelize.define('Subject', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  code: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  universityId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'universities',
      key: 'id'
    },
    comment: 'Reference to University'
  },
  departmentId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'departments',
      key: 'id'
    },
    comment: 'Reference to Department'
  },
  department: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'Legacy department name - use departmentId for new implementations'
  },
  year: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 1,
      max: 4
    },
    comment: 'Academic year'
  },
  credits: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: null,
    comment: 'Legacy credits column - use theory_credits, practical_credits, total_credits for new implementations'
  },
  theoryCredits: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: null,
    comment: 'Theory credits for the subject'
  },
  practicalCredits: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: null,
    comment: 'Practical credits for the subject'
  },
  totalCredits: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: null,
    comment: 'Total credits (theory + practical + termwork)'
  },
  hasPractical: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
    comment: 'Whether subject has practical component'
  },
  semester: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: null,
    validate: {
      min: 1,
      max: 8
    },
    comment: 'Semester number (1-8)'
  },
  termworkCredits: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: null,
    comment: 'Termwork credits for the subject'
  },
  courseType: {
    type: DataTypes.STRING,
    allowNull: true,
    defaultValue: null,
    comment: 'Course type (BS, ES, AE, VS, LL, IK, etc.)'
  },
  alternateGroup: {
    type: DataTypes.STRING,
    allowNull: true,
    defaultValue: null,
    comment: 'Group identifier for alternate subjects (e.g., physics_chemistry)'
  },
  theoryHours: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: null,
    comment: 'Theory hours per week (L)'
  },
  termworkHours: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: null,
    comment: 'Termwork hours per week (T)'
  },
  practicalHours: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: null,
    comment: 'Practical hours per week (P)'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Whether subject is currently active'
  }
}, {
  indexes: [
    {
      fields: ['department', 'year']
    },
    {
      fields: ['code']
    },
    {
      fields: ['semester']
    },
    {
      fields: ['university_id']
    },
    {
      fields: ['department_id']
    }
  ]
});

// Instance methods for component credits
Subject.prototype.getComponentCredits = function(component) {
  switch (component.toLowerCase()) {
    case 'theory':
      return this.theoryCredits || 0;
    case 'practical':
      return this.practicalCredits || 0;
    case 'termwork':
      return this.termworkCredits || 0;
    default:
      return 0;
  }
};

Subject.prototype.hasComponent = function(component) {
  switch (component.toLowerCase()) {
    case 'theory':
      return this.theoryCredits > 0;
    case 'practical':
      return this.practicalCredits > 0;
    case 'termwork':
      return this.termworkCredits > 0;
    default:
      return false;
  }
};

Subject.prototype.getAvailableComponents = function() {
  const components = [];
  if (this.theoryCredits > 0) components.push('theory');
  if (this.practicalCredits > 0) components.push('practical');
  if (this.termworkCredits > 0) components.push('termwork');
  return components;
};

Subject.prototype.calculateCreditsForComponents = function(passedComponents = []) {
  let totalCredits = 0;
  passedComponents.forEach(component => {
    totalCredits += this.getComponentCredits(component);
  });
  return totalCredits;
};

Subject.prototype.calculateCreditsLostForComponents = function(failedComponents = []) {
  let lostCredits = 0;
  failedComponents.forEach(component => {
    lostCredits += this.getComponentCredits(component);
  });
  return lostCredits;
};

Subject.prototype.getTotalCredits = function() {
  if (this.totalCredits) {
    return this.totalCredits;
  }
  // Calculate from components
  return (this.theoryCredits || 0) + (this.practicalCredits || 0) + (this.termworkCredits || 0);
};

// Static methods
Subject.findBySemester = async function(semester, departmentId = null) {
  const where = { semester, isActive: true };
  if (departmentId) {
    where.departmentId = departmentId;
  }
  return await this.findAll({
    where,
    order: [['name', 'ASC']]
  });
};

Subject.findByYearAndDepartment = async function(year, departmentId) {
  return await this.findAll({
    where: {
      year,
      departmentId,
      isActive: true
    },
    order: [['semester', 'ASC'], ['name', 'ASC']]
  });
};

module.exports = Subject;
