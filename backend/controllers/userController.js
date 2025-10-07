const { User, Department, University, Payment } = require('../models');
const { Op, fn, col } = require('sequelize');

// Get all users (admin only)
const getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, userType } = req.query;
    const offset = (page - 1) * limit;

    // Build where clause
    const where = {};
    
    if (search) {
      where[Op.or] = [
        { email: { [Op.like]: `%${search}%` } },
        { firstName: { [Op.like]: `%${search}%` } },
        { lastName: { [Op.like]: `%${search}%` } }
      ];
    }

    if (userType) {
      where.userType = userType;
    }

    const { count, rows: users } = await User.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['createdAt', 'DESC']],
    });

    res.json({
      users,
      pagination: {
        total: count,
        pages: Math.ceil(count / limit),
        currentPage: parseInt(page),
        limit: parseInt(limit),
      },
    });
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({
      error: 'Failed to fetch users',
      code: 'FETCH_USERS_ERROR'
    });
  }
};

// Get user by ID (admin/faculty)
const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    // Students can only view their own profile
    if (req.user.userType === 'student' && req.user.id !== parseInt(id)) {
      return res.status(403).json({
        error: 'Access denied',
        code: 'ACCESS_DENIED'
      });
    }

    res.json({ user });
  } catch (error) {
    console.error('Get user by ID error:', error);
    res.status(500).json({
      error: 'Failed to fetch user',
      code: 'FETCH_USER_ERROR'
    });
  }
};

// Update user (admin only)
const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { email, firstName, lastName, userType, isActive } = req.body;

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    // Check if email is being changed and if it's already taken
    if (email && email !== user.email) {
      const existingUser = await User.findOne({ where: { email } });
      if (existingUser) {
        return res.status(400).json({
          error: 'Email already in use',
          code: 'EMAIL_EXISTS'
        });
      }
    }

    // Update user
    await user.update({
      email: email !== undefined ? email : user.email,
      firstName: firstName !== undefined ? firstName : user.firstName,
      lastName: lastName !== undefined ? lastName : user.lastName,
      userType: userType !== undefined ? userType : user.userType,
      isActive: isActive !== undefined ? isActive : user.isActive,
    });

    res.json({
      message: 'User updated successfully',
      user,
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      error: 'Failed to update user',
      code: 'UPDATE_USER_ERROR'
    });
  }
};

// Delete user (admin only)
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    // Prevent admin from deleting themselves
    if (req.user.id === parseInt(id)) {
      return res.status(400).json({
        error: 'Cannot delete your own account',
        code: 'SELF_DELETE_ERROR'
      });
    }

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    await user.destroy();

    res.json({
      message: 'User deleted successfully',
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      error: 'Failed to delete user',
      code: 'DELETE_USER_ERROR'
    });
  }
};

// Deactivate user (admin only)
const deactivateUser = async (req, res) => {
  try {
    const { id } = req.params;

    // Prevent admin from deactivating themselves
    if (req.user.id === parseInt(id)) {
      return res.status(400).json({
        error: 'Cannot deactivate your own account',
        code: 'SELF_DEACTIVATE_ERROR'
      });
    }

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    await user.update({ isActive: false });

    res.json({
      message: 'User deactivated successfully',
      user,
    });
  } catch (error) {
    console.error('Deactivate user error:', error);
    res.status(500).json({
      error: 'Failed to deactivate user',
      code: 'DEACTIVATE_USER_ERROR'
    });
  }
};

// Activate user (admin only)
const activateUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    await user.update({ isActive: true });

    res.json({
      message: 'User activated successfully',
      user,
    });
  } catch (error) {
    console.error('Activate user error:', error);
    res.status(500).json({
      error: 'Failed to activate user',
      code: 'ACTIVATE_USER_ERROR'
    });
  }
};

// Get dashboard stats (admin/faculty)
const getDashboardStats = async (req, res) => {
  try {
    const totalUsers = await User.count();
    const totalStudents = await User.count({ where: { userType: 'student' } });
    const totalFaculty = await User.count({ where: { userType: 'faculty' } });
    const totalAdmins = await User.count({ where: { userType: 'admin' } });
    const activeUsers = await User.count({ where: { isActive: true } });
    const inactiveUsers = await User.count({ where: { isActive: false } });

    // Recent users (last 7 days)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentUsers = await User.count({
      where: {
        createdAt: {
          [Op.gte]: sevenDaysAgo
        }
      }
    });

    res.json({
      stats: {
        totalUsers,
        totalStudents,
        totalFaculty,
        totalAdmins,
        activeUsers,
        inactiveUsers,
        recentUsers,
      },
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({
      error: 'Failed to fetch dashboard stats',
      code: 'DASHBOARD_STATS_ERROR'
    });
  }
};

// Students overview for Principal/HOD
const getStudentsOverview = async (req, res) => {
  try {
    const requester = req.user;

    if (requester.userType !== 'faculty' && requester.userType !== 'admin') {
      return res.status(403).json({ error: 'Forbidden', code: 'FORBIDDEN' });
    }

    // Scope determination
    const where = { userType: 'student', isActive: true };
    if (requester.userType === 'faculty') {
      if (requester.facultyRole === 'principal') {
        // Principal sees all
      } else {
        // HOD and regular faculty see only their assigned department(s)
        let deptIds = [];
        if (Array.isArray(requester.assignedDepartments) && requester.assignedDepartments.length > 0) {
          deptIds = requester.assignedDepartments
            .map((d) => Number(d))
            .filter((n) => Number.isFinite(n));
        }
        if (deptIds.length === 0 && requester.departmentId) {
          deptIds = [Number(requester.departmentId)];
        }
        if (deptIds.length > 0) {
          where.departmentId = { [Op.in]: deptIds };
        } else {
          // If no department context is available, return error instead of empty set
          return res.status(403).json({ 
            error: 'Faculty user has no department assignments. Please contact admin to assign department(s).',
            code: 'NO_DEPARTMENT_ASSIGNED',
            details: {
              facultyRole: requester.facultyRole,
              departmentId: requester.departmentId,
              assignedDepartments: requester.assignedDepartments
            }
          });
        }
      }
    }
    // Admin also allowed to see all.

    // Fetch students with relations
    const students = await User.findAll({
      where,
      include: [
        { model: Department, as: 'departmentInfo', attributes: ['id', 'name', 'code', 'duration'] },
        { model: University, as: 'university', attributes: ['id', 'name', 'code'] },
      ],
      attributes: [
        'id','firstName','lastName','email','personalNumber','parentNumber','address','semester','year','departmentId','universityId','totalFees','payableFees','paidAmount','studentId','rollNumber','admissionDate'
      ],
      order: [['createdAt', 'DESC']]
    });

    // Payment aggregates per student
    const paymentWhere = {};
    if (where.departmentId) {
      // Build list of student IDs in department to limit aggregation
      const ids = students.map(s => s.id);
      if (ids.length === 0) {
        return res.json({ students: [], totals: { count: 0, totalPayable: 0, totalPaid: 0 } });
      }
      paymentWhere.studentId = ids;
    }

    const paymentAgg = await Payment.findAll({
      attributes: [
        [col('student_id'), 'studentId'],
        [fn('SUM', col('amount')), 'totalPaid'],
        [fn('MAX', col('payment_date')), 'lastPaymentDate']
      ],
      where: paymentWhere,
      group: [col('student_id')],
      raw: true
    });
    const paymentMap = new Map(paymentAgg.map(p => [String(p.studentId), p]));

    // Compose response with expected year of passing
    const response = students.map(s => {
      const dept = s.departmentInfo;
      const duration = dept?.duration || null;
      let expectedYearOfPassing = null;
      if (s.admissionDate && duration) {
        expectedYearOfPassing = new Date(s.admissionDate).getFullYear() + Number(duration);
      }
      const pay = paymentMap.get(String(s.id)) || { totalPaid: 0, lastPaymentDate: null };
      const totalPaid = Number(pay.totalPaid || 0);
      const due = Number(s.payableFees || 0) - totalPaid;

      const base = {
        id: s.id,
        name: `${s.firstName || ''} ${s.lastName || ''}`.trim(),
        email: s.email,
        personalNumber: s.personalNumber,
        parentNumber: s.parentNumber,
        address: s.address,
        university: s.university ? { id: s.university.id, name: s.university.name, code: s.university.code } : null,
        department: dept ? { id: dept.id, name: dept.name, code: dept.code } : null,
        studentId: s.studentId,
        rollNumber: s.rollNumber,
        year: s.year,
        semester: s.semester,
        admissionDate: s.admissionDate,
        expectedYearOfPassing,
      };

      // Include fees only for principal/HOD/admin
      const includeFees = requester.userType === 'admin' || (requester.userType === 'faculty' && (requester.facultyRole === 'principal' || requester.facultyRole === 'hod'));
      if (includeFees) {
        return {
          ...base,
          fees: {
            total: Number(s.totalFees || 0),
            payable: Number(s.payableFees || 0),
            paid: totalPaid,
            due: due < 0 ? 0 : due,
            lastPaymentDate: pay.lastPaymentDate || null
          }
        };
      }
      return base;
    });

    const totals = response.reduce((acc, s) => {
      acc.count += 1;
      if (s.fees) {
        acc.totalPayable += Number(s.fees.payable || 0);
        acc.totalPaid += Number(s.fees.paid || 0);
      }
      return acc;
    }, { count: 0, totalPayable: 0, totalPaid: 0 });

    res.json({ students: response, totals });
  } catch (error) {
    console.error('getStudentsOverview error:', error);
    res.status(500).json({ error: 'Failed to fetch students overview', code: 'STUDENTS_OVERVIEW_ERROR' });
  }
};

// Faculty overview for Principal/HOD
const getFacultyOverview = async (req, res) => {
  try {
    const requester = req.user;
    if (requester.userType !== 'faculty' && requester.userType !== 'admin') {
      return res.status(403).json({ error: 'Forbidden', code: 'FORBIDDEN' });
    }

    const where = { userType: 'faculty', isActive: true };
    if (requester.userType === 'faculty' && requester.facultyRole === 'hod') {
      where.departmentId = requester.departmentId || null;
    }

    const faculty = await User.findAll({
      where,
      include: [
        { model: Department, as: 'departmentInfo', attributes: ['id', 'name', 'code'] },
        { model: University, as: 'university', attributes: ['id', 'name', 'code'] },
      ],
      attributes: ['id','firstName','lastName','email','personalNumber','facultyRole','departmentId','universityId','employeeId','canManageFaculty','isActive'],
      order: [['createdAt', 'DESC']]
    });

    const response = faculty.map(f => ({
      id: f.id,
      name: `${f.firstName || ''} ${f.lastName || ''}`.trim(),
      email: f.email,
      personalNumber: f.personalNumber,
      facultyRole: f.facultyRole,
      employeeId: f.employeeId,
      canManageFaculty: !!f.canManageFaculty,
      department: f.departmentInfo ? { id: f.departmentInfo.id, name: f.departmentInfo.name, code: f.departmentInfo.code } : null,
      university: f.university ? { id: f.university.id, name: f.university.name, code: f.university.code } : null,
      isActive: f.isActive
    }));

    res.json({ faculty: response, totals: { count: response.length } });
  } catch (error) {
    console.error('getFacultyOverview error:', error);
    res.status(500).json({ error: 'Failed to fetch faculty overview', code: 'FACULTY_OVERVIEW_ERROR' });
  }
};

module.exports = {
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  deactivateUser,
  activateUser,
  getDashboardStats,
  getStudentsOverview,
  getFacultyOverview,
};
