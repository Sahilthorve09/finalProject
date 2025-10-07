const { User, Department, University } = require('../models');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

// Generate employee ID based on department and year
const generateEmployeeId = async (departmentCode, facultyRole) => {
  const year = new Date().getFullYear().toString().slice(-2);
  
  if (facultyRole === 'principal') {
    return `PRN-${year}`;
  }
  
  const prefix = departmentCode || 'GEN';
  const count = await User.count({
    where: {
      userType: 'faculty',
      departmentId: { [require('sequelize').Op.ne]: null }
    }
  });
  
  const sequence = String(count + 1).padStart(3, '0');
  return `${prefix}-${year}-${sequence}`;
};

// Generate temporary password (simplified to match student flow)
const generateTempPassword = () => {
  return 'faculty';
};

// Create faculty account (Admin/Principal/HOD only)
const createFaculty = async (req, res) => {
  try {
    const user = req.user;
    
    // Check permissions
    if (user.userType !== 'admin' && 
        !(user.userType === 'faculty' && ['principal', 'hod'].includes(user.facultyRole))) {
      return res.status(403).json({
        error: 'Insufficient permissions',
        code: 'FORBIDDEN'
      });
    }

    const {
      email,
      firstName,
      lastName,
      facultyRole,
      departmentId,
      universityId,
      assignedDepartments,
      personalNumber,
      phone,
      gender,
      address,
      specialization,
      password
    } = req.body;

    // Validate required fields
    if (!email || !firstName || !lastName || !facultyRole) {
      return res.status(400).json({
        error: 'Email, firstName, lastName, and facultyRole are required',
        code: 'VALIDATION_ERROR'
      });
    }

    // Check if email already exists
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({
        error: 'Email already exists',
        code: 'EMAIL_EXISTS'
      });
    }

    // Role-specific validations
    if (facultyRole === 'principal') {
      // Check if principal already exists
      const existingPrincipal = await User.findOne({
        where: {
          userType: 'faculty',
          facultyRole: 'principal',
          isActive: true
        }
      });
      
      if (existingPrincipal) {
        return res.status(400).json({
          error: 'Principal already exists in the system',
          code: 'PRINCIPAL_EXISTS'
        });
      }
    }

    if (facultyRole === 'hod' && departmentId) {
      // Check if HOD already exists for this department
      const existingHOD = await User.findOne({
        where: {
          userType: 'faculty',
          facultyRole: 'hod',
          departmentId,
          isActive: true
        }
      });
      
      if (existingHOD) {
        return res.status(400).json({
          error: 'HOD already exists for this department',
          code: 'HOD_EXISTS'
        });
      }
    }

    // Get department info for employee ID generation
    let department = null;
    if (departmentId) {
      department = await Department.findByPk(departmentId);
    }

    // Generate employee ID and password (admin-specified or temporary)
    const employeeId = await generateEmployeeId(department?.code, facultyRole);

    let finalPasswordPlain = password && typeof password === 'string' && password.length >= 6 
      ? password 
      : 'faculty';

    // Do not pre-hash here; model hooks will hash on create/update
    let canManageFaculty = false;
    let finalAssignedDepartments = null;

    if (facultyRole === 'principal') {
      canManageFaculty = true;
      // Principal can access all departments
      const allDepartments = await Department.findAll({ 
        where: { isActive: true },
        attributes: ['id'] 
      });
      finalAssignedDepartments = allDepartments.map(dept => dept.id);
    } else if (facultyRole === 'hod' && departmentId) {
      canManageFaculty = true;
      finalAssignedDepartments = [departmentId];
    } else if (assignedDepartments && Array.isArray(assignedDepartments)) {
      finalAssignedDepartments = assignedDepartments;
    }

    // Create faculty user
    const facultyUser = await User.create({
      email,
      password: finalPasswordPlain, // Model hook will hash
      userType: 'faculty',
      facultyRole,
      firstName,
      lastName,
      gender: gender || null,
      universityId,
      departmentId,
      employeeId,
      tempPassword: null,
      mustChangePassword: false,
      assignedDepartments: finalAssignedDepartments,
      canManageFaculty,
      personalNumber: phone || personalNumber || null,
      address,
      isActive: true
    });


    // Return response (excluding sensitive data)
    const responseData = {
      id: facultyUser.id,
      email: facultyUser.email,
      firstName: facultyUser.firstName,
      lastName: facultyUser.lastName,
      gender: facultyUser.gender,
      userType: facultyUser.userType,
      facultyRole: facultyUser.facultyRole,
      employeeId: facultyUser.employeeId,
      departmentId: facultyUser.departmentId,
      tempPassword: facultyUser.tempPassword, // Include temp only if auto-generated
      mustChangePassword: facultyUser.mustChangePassword,
      assignedDepartments: facultyUser.assignedDepartments,
      canManageFaculty: facultyUser.canManageFaculty,
      createdAt: facultyUser.createdAt
    };

    res.status(201).json({
      message: 'Faculty account created successfully',
      faculty: responseData,
      instructions: facultyUser.tempPassword 
        ? `Please provide the temporary password to ${firstName} ${lastName}. They must change it on first login.`
        : `Account created with admin-set password for ${firstName} ${lastName}.`
    });

  } catch (error) {
    console.error('Create faculty error:', error);
    res.status(500).json({
      error: 'Failed to create faculty account',
      code: 'CREATE_FACULTY_ERROR',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Get all faculty members (with filtering)
const getFacultyList = async (req, res) => {
  try {
    const user = req.user;
    const { 
      page = 1, 
      limit = 10, 
      role, 
      departmentId, 
      search,
      includeInactive = false 
    } = req.query;

    let whereClause = {
      userType: 'faculty'
    };

    // Apply role-based access control
    if (user.userType === 'faculty') {
      if (user.facultyRole === 'hod') {
        // HOD can only see faculty in their department
        whereClause.departmentId = user.departmentId;
      } else if (user.facultyRole === 'faculty') {
        // Regular faculty can only see themselves and colleagues in same department
        whereClause.departmentId = user.departmentId;
      }
      // Principal can see all faculty (no additional restriction)
    }

    // Apply filters
    if (role) {
      whereClause.facultyRole = role;
    }
    
    if (departmentId) {
      whereClause.departmentId = departmentId;
    }

    if (!includeInactive) {
      whereClause.isActive = true;
    }

    if (search) {
      const { Op } = require('sequelize');
      whereClause[Op.or] = [
        { firstName: { [Op.like]: `%${search}%` } },
        { lastName: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
        { employeeId: { [Op.like]: `%${search}%` } }
      ];
    }

    const offset = (page - 1) * limit;

    const { rows: faculty, count: totalCount } = await User.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Department,
          as: 'departmentInfo',
          attributes: ['id', 'name', 'code']
        },
        {
          model: University,
          as: 'university',
          attributes: ['id', 'name', 'code']
        }
      ],
      attributes: [
        'id', 'email', 'firstName', 'lastName', 'userType', 'facultyRole',
        'employeeId', 'departmentId', 'universityId', 'personalNumber',
        'assignedDepartments', 'canManageFaculty', 'mustChangePassword',
        'isActive', 'lastLogin', 'createdAt'
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset
    });

    res.json({
      faculty,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalCount / limit),
        totalCount,
        hasNextPage: offset + faculty.length < totalCount,
        hasPreviousPage: page > 1
      }
    });

  } catch (error) {
    console.error('Get faculty list error:', error);
    res.status(500).json({
      error: 'Failed to fetch faculty list',
      code: 'FETCH_FACULTY_ERROR'
    });
  }
};

// Update faculty details
const updateFaculty = async (req, res) => {
  try {
    const user = req.user;
    const { facultyId } = req.params;
    const updateData = req.body;

    // Get the faculty member to update
    const faculty = await User.findOne({
      where: {
        id: facultyId,
        userType: 'faculty'
      }
    });

    if (!faculty) {
      return res.status(404).json({
        error: 'Faculty member not found',
        code: 'FACULTY_NOT_FOUND'
      });
    }

    // Check permissions
    const canUpdate = (
      user.userType === 'admin' ||
      (user.userType === 'faculty' && user.facultyRole === 'principal') ||
      (user.userType === 'faculty' && user.facultyRole === 'hod' && faculty.departmentId === user.departmentId) ||
      (user.id === faculty.id) // Self update
    );

    if (!canUpdate) {
      return res.status(403).json({
        error: 'Insufficient permissions to update this faculty member',
        code: 'FORBIDDEN'
      });
    }

    // Remove sensitive fields that shouldn't be updated directly
    delete updateData.password;
    delete updateData.tempPassword;
    delete updateData.userType;
    delete updateData.employeeId;

    // Role-specific validations for role changes
    if (updateData.facultyRole && updateData.facultyRole !== faculty.facultyRole) {
      if (user.userType !== 'admin' && user.facultyRole !== 'principal') {
        return res.status(403).json({
          error: 'Only admin or principal can change faculty roles',
          code: 'ROLE_CHANGE_FORBIDDEN'
        });
      }

      // Check role-specific constraints
      if (updateData.facultyRole === 'principal') {
        const existingPrincipal = await User.findOne({
          where: {
            userType: 'faculty',
            facultyRole: 'principal',
            isActive: true,
            id: { [require('sequelize').Op.ne]: facultyId }
          }
        });
        
        if (existingPrincipal) {
          return res.status(400).json({
            error: 'Principal already exists in the system',
            code: 'PRINCIPAL_EXISTS'
          });
        }
      }

      if (updateData.facultyRole === 'hod' && updateData.departmentId) {
        const existingHOD = await User.findOne({
          where: {
            userType: 'faculty',
            facultyRole: 'hod',
            departmentId: updateData.departmentId,
            isActive: true,
            id: { [require('sequelize').Op.ne]: facultyId }
          }
        });
        
        if (existingHOD) {
          return res.status(400).json({
            error: 'HOD already exists for this department',
            code: 'HOD_EXISTS'
          });
        }
      }
    }

    // Update the faculty member
    await faculty.update(updateData);


    // Fetch updated faculty with relations
    const updatedFaculty = await User.findByPk(faculty.id, {
      include: [
        {
          model: Department,
          as: 'departmentInfo',
          attributes: ['id', 'name', 'code']
        },
        {
          model: University,
          as: 'university',
          attributes: ['id', 'name', 'code']
        }
      ],
      attributes: [
        'id', 'email', 'firstName', 'lastName', 'userType', 'facultyRole',
        'employeeId', 'departmentId', 'universityId', 'personalNumber',
        'assignedDepartments', 'canManageFaculty', 'isActive', 'updatedAt'
      ]
    });

    res.json({
      message: 'Faculty member updated successfully',
      faculty: updatedFaculty
    });

  } catch (error) {
    console.error('Update faculty error:', error);
    res.status(500).json({
      error: 'Failed to update faculty member',
      code: 'UPDATE_FACULTY_ERROR'
    });
  }
};

// Reset faculty password (generate new temporary password)
const resetFacultyPassword = async (req, res) => {
  try {
    const user = req.user;
    const { facultyId } = req.params;

    // Get the faculty member
    const faculty = await User.findOne({
      where: {
        id: facultyId,
        userType: 'faculty'
      }
    });

    if (!faculty) {
      return res.status(404).json({
        error: 'Faculty member not found',
        code: 'FACULTY_NOT_FOUND'
      });
    }

    // Check permissions
    const canReset = (
      user.userType === 'admin' ||
      (user.userType === 'faculty' && user.facultyRole === 'principal') ||
      (user.userType === 'faculty' && user.facultyRole === 'hod' && faculty.departmentId === user.departmentId)
    );

    if (!canReset) {
      return res.status(403).json({
        error: 'Insufficient permissions to reset password',
        code: 'FORBIDDEN'
      });
    }

    // Generate new temporary password
    const tempPassword = 'faculty';

    // Update faculty password to default (model hook will hash)
    await faculty.update({
      password: tempPassword,
      tempPassword: null,
      mustChangePassword: false
    });

    res.json({
      message: 'Password reset successfully',
      tempPassword: tempPassword,
      instructions: `Password has been reset to default. Share it with ${faculty.firstName} ${faculty.lastName}.`
    });

  } catch (error) {
    console.error('Reset faculty password error:', error);
    res.status(500).json({
      error: 'Failed to reset password',
      code: 'PASSWORD_RESET_ERROR'
    });
  }
};

// Get faculty statistics
const getFacultyStats = async (req, res) => {
  try {
    const user = req.user;

    // Base query
    let whereClause = { userType: 'faculty', isActive: true };

    // Apply role-based filtering
    if (user.userType === 'faculty' && user.facultyRole === 'hod') {
      whereClause.departmentId = user.departmentId;
    }

    const [totalFaculty, principals, hods, regularFaculty] = await Promise.all([
      User.count({ where: whereClause }),
      User.count({ where: { ...whereClause, facultyRole: 'principal' } }),
      User.count({ where: { ...whereClause, facultyRole: 'hod' } }),
      User.count({ where: { ...whereClause, facultyRole: 'faculty' } })
    ]);

    res.json({
      totalFaculty,
      principals,
      hods,
      regularFaculty,
      breakdown: {
        principal: principals,
        hod: hods,
        faculty: regularFaculty
      }
    });

  } catch (error) {
    console.error('Get faculty stats error:', error);
    res.status(500).json({
      error: 'Failed to fetch faculty statistics',
      code: 'FACULTY_STATS_ERROR'
    });
  }
};

// Check availability of principal and HOD for a given department
const getFacultyAvailability = async (req, res) => {
  try {
    const { departmentId } = req.query;

    const principalCount = await User.count({
      where: { userType: 'faculty', facultyRole: 'principal', isActive: true }
    });

    let hodCount = null;
    if (departmentId) {
      hodCount = await User.count({
        where: { userType: 'faculty', facultyRole: 'hod', departmentId: parseInt(departmentId), isActive: true }
      });
    }

    res.json({
      principalAvailable: principalCount === 0,
      hodAvailable: hodCount === null ? null : hodCount === 0
    });
  } catch (error) {
    console.error('Get faculty availability error:', error);
    res.status(500).json({
      error: 'Failed to fetch availability',
      code: 'FACULTY_AVAILABILITY_ERROR'
    });
  }
};

module.exports = {
  createFaculty,
  getFacultyList,
  updateFaculty,
  resetFacultyPassword,
  getFacultyStats,
  getFacultyAvailability
};
