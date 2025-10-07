const { User, University, Department } = require('../models');
const { Op } = require('sequelize');


// Calculate fees after scholarship using department object
const calculateFees = (departmentData, scholarshipPercentage) => {
  const totalFees = parseFloat(departmentData.annualFees) || 100000; // Use department fees from database
  const scholarship = parseInt(scholarshipPercentage) || 0;
  const scholarshipAmount = (totalFees * scholarship) / 100;
  const payableFees = totalFees - scholarshipAmount;
  
  return {
    totalFees,
    scholarshipAmount,
    payableFees
  };
};

// Generate unique student email and IDs (studentId/rollNumber)
const generateStudentCredentials = async (firstName, lastName, departmentData, year) => {
  // Clean names for email generation (remove spaces, special characters)
  const cleanFirstName = (firstName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const cleanLastName = (lastName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const baseEmail = `${cleanFirstName}.${cleanLastName}`.replace(/^\./, '').replace(/\.$/, '') || 'student';
  const currentYear = new Date().getFullYear();
  const shortYear = currentYear.toString().slice(-2);

  // Department code from model or name
  const departmentCode = (departmentData.code || departmentData.name || 'GEN').toUpperCase().slice(0, 3);

  // Choose a starting sequence index using current count, then probe until unique
  let seq = (await User.count({ where: { departmentId: departmentData.id, year, userType: 'student' } })) + 1;
  let studentId = '';
  let rollNumber = '';

  // Probe loop: avoid collisions on studentId, rollNumber, and also universityCode (we set it to studentId later)
  // In case of sparse sequences (deleted students), we keep incrementing until we find a free slot.
  // Limit attempts defensively
  for (let attempts = 0; attempts < 10000; attempts++) {
    const num = String(seq).padStart(3, '0');
    const candidateStudentId = `${departmentCode}-${shortYear}-${num}`;
    const candidateRoll = `${year}${departmentCode}${num}`;

    const clash = await User.findOne({
      where: {
        [Op.or]: [
          { studentId: candidateStudentId },
          { rollNumber: candidateRoll },
          { universityCode: candidateStudentId },
        ],
      },
    });

    if (!clash) {
      studentId = candidateStudentId;
      rollNumber = candidateRoll;
      break;
    }
    seq += 1;
  }

  // Generate unique email for login
  let emailCounter = 1;
  let email = `${baseEmail}@unispider.edu`;
  while (await User.findOne({ where: { email } })) {
    email = `${baseEmail}${emailCounter}@unispider.edu`;
    emailCounter++;
  }

  return { email, studentId, rollNumber };
};

// Admit a new student
const admitStudent = async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      departmentId,
      universityId,
      year,
      personalEmail, // Student's personal email for contact
      phone,
      address,
      dateOfBirth,
      gender,
      scholarship = '0' // Scholarship percentage
    } = req.body;

    // Validate required fields
    if (!firstName || !lastName || !departmentId || !universityId || !year) {
      return res.status(400).json({
        error: 'First name, last name, department, university, and year are required',
        code: 'MISSING_REQUIRED_FIELDS'
      });
    }

    // Fetch department and university data
    const departmentData = await Department.findByPk(departmentId, {
      include: [{
        model: University,
        as: 'university'
      }]
    });

    if (!departmentData) {
      return res.status(400).json({
        error: 'Department not found',
        code: 'DEPARTMENT_NOT_FOUND'
      });
    }

    if (departmentData.universityId !== parseInt(universityId)) {
      return res.status(400).json({
        error: 'Department does not belong to the specified university',
        code: 'INVALID_DEPARTMENT_UNIVERSITY'
      });
    }

    // Business rules: prevent duplicates
    // 1) Block when both firstName and lastName match an existing student
    // MySQL string comparisons are case-insensitive in default collations
    const nameDuplicate = await User.findOne({
      where: {
        userType: 'student',
        firstName: { [Op.eq]: firstName },
        lastName: { [Op.eq]: lastName },
      },
    });
    if (nameDuplicate) {
      return res.status(409).json({
        error: 'A student with the same first and last name already exists',
        code: 'DUPLICATE_NAME'
      });
    }

    // 2) Block duplicate phone (personalNumber) if provided
    if (phone) {
      const phoneDuplicate = await User.findOne({ where: { userType: 'student', personalNumber: { [Op.eq]: phone } } });
      if (phoneDuplicate) {
        return res.status(409).json({
          error: 'Phone number already in use by another student',
          code: 'DUPLICATE_PHONE'
        });
      }
    }

    // Generate student credentials
    const credentials = await generateStudentCredentials(firstName, lastName, departmentData, year);
    
    // Calculate fees based on department and scholarship
    const feesCalculation = calculateFees(departmentData, scholarship);

    // Create student account
    const student = await User.create({
      email: credentials.email,
      password: 'student', // Default password
      userType: 'student',
      universityCode: credentials.studentId,
      firstName,
      lastName,
      universityId: parseInt(universityId),
      departmentId: parseInt(departmentId),
      department: departmentData.name, // Keep for backward compatibility
      year,
      studentId: credentials.studentId,
      rollNumber: credentials.rollNumber,
      admissionDate: new Date(),
      scholarship,
      totalFees: feesCalculation.totalFees,
      payableFees: feesCalculation.payableFees,
      personalNumber: phone || null,
      address: address || null,
      dateOfBirth: dateOfBirth || null,
      isActive: true
    });

    // Return student info with credentials (password will be filtered out by toJSON)
      res.status(201).json({
      message: 'Student admitted successfully',
      student: {
        ...student.toJSON(),
        loginEmail: credentials.email,
        defaultPassword: 'student', // Include for admin to see
        studentId: credentials.studentId,
        rollNumber: credentials.rollNumber
      },
      feesDetails: {
        totalFees: feesCalculation.totalFees,
        scholarshipPercentage: scholarship + '%',
        scholarshipAmount: feesCalculation.scholarshipAmount,
        payableFees: feesCalculation.payableFees
      }
    });
  } catch (error) {
    console.error('Admission error:', error);
    
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({
        error: 'Student with this information already exists',
        code: 'DUPLICATE_STUDENT'
      });
    }
    
    res.status(500).json({
      error: 'Failed to admit student',
      code: 'ADMISSION_ERROR',
      details: error.message
    });
  }
};

// Get all students (with filters)
const getAllStudents = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      search, 
      department, 
      year,
      sortBy = 'createdAt',
      sortOrder = 'DESC'
    } = req.query;
    
    const offset = (page - 1) * limit;

    // Build where clause
    const where = { userType: 'student' };
    
    if (search) {
      where[Op.or] = [
        { firstName: { [Op.like]: `%${search}%` } },
        { lastName: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
        { studentId: { [Op.like]: `%${search}%` } },
        { rollNumber: { [Op.like]: `%${search}%` } }
      ];
    }

    if (department) {
      where.department = department;
    }

    if (year) {
      where.year = parseInt(year);
    }

    const { count, rows: students } = await User.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [[sortBy, sortOrder.toUpperCase()]],
    });

    res.json({
      students,
      pagination: {
        total: count,
        pages: Math.ceil(count / limit),
        currentPage: parseInt(page),
        limit: parseInt(limit),
      },
    });
  } catch (error) {
    console.error('Get students error:', error);
    res.status(500).json({
      error: 'Failed to fetch students',
      code: 'FETCH_STUDENTS_ERROR'
    });
  }
};

// Get student statistics
const getStudentStats = async (req, res) => {
  try {
    const totalStudents = await User.count({ where: { userType: 'student' } });
    const activeStudents = await User.count({ 
      where: { userType: 'student', isActive: true } 
    });
    
    // Get students by department
    const departmentStats = await User.findAll({
      where: { userType: 'student' },
      attributes: [
        'department',
        [User.sequelize.fn('COUNT', '*'), 'count']
      ],
      group: ['department'],
      raw: true
    });

    // Get students by year
    const yearStats = await User.findAll({
      where: { userType: 'student' },
      attributes: [
        'year',
        [User.sequelize.fn('COUNT', '*'), 'count']
      ],
      group: ['year'],
      raw: true
    });

    // Recent admissions (last 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentAdmissions = await User.count({
      where: {
        userType: 'student',
        admissionDate: {
          [Op.gte]: thirtyDaysAgo
        }
      }
    });

    res.json({
      stats: {
        totalStudents,
        activeStudents,
        inactiveStudents: totalStudents - activeStudents,
        recentAdmissions,
        departmentStats: departmentStats.map(stat => ({
          department: stat.department || 'Not Specified',
          count: parseInt(stat.count)
        })),
        yearStats: yearStats.map(stat => ({
          year: stat.year || 'Not Specified',
          count: parseInt(stat.count)
        }))
      }
    });
  } catch (error) {
    console.error('Get student stats error:', error);
    res.status(500).json({
      error: 'Failed to fetch student statistics',
      code: 'STATS_ERROR'
    });
  }
};

// Generate unique faculty email and employeeId
const generateFacultyCredentials = async (firstName, lastName, departmentData) => {
  const cleanFirstName = firstName.toLowerCase().replace(/[^a-z0-9]/g, '');
  const cleanLastName = lastName.toLowerCase().replace(/[^a-z0-9]/g, '');
  const baseEmail = `${cleanFirstName}.${cleanLastName}`;
  const shortYear = new Date().getFullYear().toString().slice(-2);
  const deptCode = departmentData?.code || departmentData?.name?.toUpperCase()?.slice(0,3) || 'GEN';

  // Next sequence for this department
  const count = await User.count({ where: { userType: 'faculty', departmentId: departmentData?.id || null } });
  const seq = String(count + 1).padStart(3, '0');
  const employeeId = `${deptCode}-${shortYear}-${seq}`;

  let emailCounter = 1;
  let email = `${baseEmail}@unispider.edu`;
  while (await User.findOne({ where: { email } })) {
    email = `${baseEmail}${emailCounter}@unispider.edu`;
    emailCounter++;
  }

  return { email, employeeId };
};

// Admit a new faculty (admin only)
const admitFaculty = async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      universityId,
      departmentId, // optional for principal
      facultyRole = 'faculty', // 'principal' | 'hod' | 'faculty'
      gender,
      phone,
      address
    } = req.body;

    if (!firstName || !lastName || !universityId) {
      return res.status(400).json({ error: 'firstName, lastName, universityId are required', code: 'MISSING_REQUIRED_FIELDS' });
    }

    // Validate facultyRole and department logic
    if (facultyRole === 'hod' && !departmentId) {
      return res.status(400).json({ error: 'HOD requires departmentId', code: 'HOD_DEPARTMENT_REQUIRED' });
    }

    // Validate university & department
    const departmentData = departmentId ? await Department.findByPk(departmentId) : null;
    if (facultyRole !== 'principal' && !departmentData) {
      return res.status(400).json({ error: 'Department not found', code: 'DEPARTMENT_NOT_FOUND' });
    }
    if (departmentData && departmentData.universityId !== parseInt(universityId)) {
      return res.status(400).json({ error: 'Department does not belong to the specified university', code: 'INVALID_DEPARTMENT_UNIVERSITY' });
    }

    // Uniqueness constraints
    if (facultyRole === 'principal') {
      const existingPrincipal = await User.findOne({ where: { userType: 'faculty', facultyRole: 'principal', isActive: true } });
      if (existingPrincipal) {
        return res.status(400).json({ error: 'Principal already exists', code: 'PRINCIPAL_EXISTS' });
      }
    }
    if (facultyRole === 'hod') {
      const existingHod = await User.findOne({ where: { userType: 'faculty', facultyRole: 'hod', departmentId: parseInt(departmentId), isActive: true } });
      if (existingHod) {
        return res.status(400).json({ error: 'HOD already exists for this department', code: 'HOD_EXISTS' });
      }
    }

    // Generate credentials (email/employeeId)
    const creds = await generateFacultyCredentials(firstName, lastName, departmentData);
    const finalEmail = creds.email; // always use generated login email

    // Ensure email uniqueness (paranoia check)
    const existingEmail = await User.findOne({ where: { email: finalEmail } });
    if (existingEmail) {
      return res.status(400).json({ error: 'Email already exists', code: 'EMAIL_EXISTS' });
    }

    // Always set default password like student flow
    const finalPasswordPlain = 'faculty';

    // Create faculty user (model hooks will hash password)
    const faculty = await User.create({
      email: finalEmail,
      password: finalPasswordPlain,
      userType: 'faculty',
      facultyRole,
      firstName,
      lastName,
      gender: gender || null,
      universityId: parseInt(universityId),
      departmentId: departmentData ? parseInt(departmentId) : null,
      department: departmentData?.name || null,
      employeeId: creds.employeeId,
      isActive: true,
      personalNumber: phone || null,
      address: address || null,
      tempPassword: null,
      mustChangePassword: false
    });

    return res.status(201).json({
      message: 'Faculty admitted successfully',
      faculty: {
        ...faculty.toJSON(),
        loginEmail: finalEmail,
        defaultPassword: finalPasswordPlain
      }
    });
  } catch (error) {
    console.error('Admit faculty error:', error);
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ error: 'Faculty already exists with given data', code: 'DUPLICATE_FACULTY' });
    }
    return res.status(500).json({ error: 'Failed to admit faculty', code: 'ADMIT_FACULTY_ERROR', details: error.message });
  }
};

// Update student information
const updateStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Don't allow updating certain fields
    const protectedFields = ['email', 'password', 'userType', 'studentId', 'rollNumber'];
    protectedFields.forEach(field => delete updates[field]);

    const student = await User.findOne({
      where: { id, userType: 'student' }
    });

    if (!student) {
      return res.status(404).json({
        error: 'Student not found',
        code: 'STUDENT_NOT_FOUND'
      });
    }

    await student.update(updates);

    res.json({
      message: 'Student updated successfully',
      student
    });
  } catch (error) {
    console.error('Update student error:', error);
    res.status(500).json({
      error: 'Failed to update student',
      code: 'UPDATE_STUDENT_ERROR'
    });
  }
};

// Get available departments and years
const getAdmissionOptions = async (req, res) => {
  try {
    const { universityId } = req.query;
    
    // Fetch universities with their departments
    let universities;
    if (universityId) {
      // Get specific university
      universities = await University.findAll({
        where: { 
          id: universityId,
          isActive: true 
        },
        include: [{
          model: Department,
          as: 'departments',
          where: { isActive: true },
          required: false
        }],
        order: [['name', 'ASC'], ['departments', 'name', 'ASC']]
      });
    } else {
      // Get all active universities
      universities = await University.findAll({
        where: { isActive: true },
        include: [{
          model: Department,
          as: 'departments',
          where: { isActive: true },
          required: false
        }],
        order: [['name', 'ASC'], ['departments', 'name', 'ASC']]
      });
    }

    const currentYear = new Date().getFullYear();
    const years = [1, 2, 3, 4]; // Academic years

    // Format response
    const formattedUniversities = universities.map(university => ({
      id: university.id,
      name: university.name,
      code: university.code,
      location: university.location,
      type: university.type,
      departments: university.departments.map(dept => ({
        id: dept.id,
        name: dept.name,
        code: dept.code,
        fullName: dept.fullName,
        description: dept.description,
        fees: parseFloat(dept.annualFees),
        currency: dept.currency,
        degree: dept.degree,
        duration: dept.duration,
        specializations: dept.specializations || [],
        intakeCapacity: dept.intakeCapacity
      }))
    }));

    res.json({
      success: true,
      universities: formattedUniversities,
      years,
      currentAcademicYear: currentYear
    });
  } catch (error) {
    console.error('Get admission options error:', error);
    res.status(500).json({
      error: 'Failed to fetch admission options',
      code: 'OPTIONS_ERROR'
    });
  }
};

module.exports = {
  admitStudent,
  getAllStudents,
  getStudentStats,
  updateStudent,
  getAdmissionOptions,
  admitFaculty,
};
