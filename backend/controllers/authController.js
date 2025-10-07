const jwt = require('jsonwebtoken');
const { User, Course } = require('../models');
const { UNIVERSITY_CODES } = require('../middleware/validation');

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
  });
};

// Register a new user
const register = async (req, res) => {
  try {
    const { email, password, universityCode, firstName, lastName } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({
        error: 'User already exists with this email',
        code: 'USER_EXISTS'
      });
    }

    // Determine user type from university code
    let userType = 'student'; // default
    if (universityCode) {
      userType = UNIVERSITY_CODES[universityCode.toUpperCase()] || 'student';
    }

    // Create new user
    // TODO: Consider adding departmentId assignment during registration
    // Currently only admin-created users (via admission/faculty endpoints) get proper department assignments
    // Self-registered users will need to be assigned departments by admins later
    const user = await User.create({
      email,
      password,
      userType,
      universityCode,
      firstName,
      lastName,
    });

    // Generate token
    const token = generateToken(user.id);

    // Return user data with token
    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user.id,
        email: user.email,
        userType: user.userType,
        firstName: user.firstName,
        lastName: user.lastName,
        universityCode: user.universityCode,
      },
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      error: 'Registration failed',
      code: 'REGISTRATION_ERROR',
      details: error.message
    });
  }
};

// Login user
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // First, try to find user in main database
    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(401).json({
        error: 'Invalid email or password',
        code: 'INVALID_CREDENTIALS'
      });
    }

    // All roles: authenticate using Users table only (no separate faculty_auth)
    
    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({
        error: 'Account is deactivated',
        code: 'ACCOUNT_DEACTIVATED'
      });
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        error: 'Invalid email or password',
        code: 'INVALID_CREDENTIALS'
      });
    }

    // Check if user must change password (for faculty with temporary passwords)
    if (user.mustChangePassword) {
      // Generate a temporary token for password change flow
      const tempToken = generateToken(user.id);
      
      return res.json({
        message: 'Password change required',
        code: 'PASSWORD_CHANGE_REQUIRED',
        tempToken,
        mustChangePassword: true,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          userType: user.userType,
          facultyRole: user.facultyRole,
          employeeId: user.employeeId
        }
      });
    }

    // Update last login
    await user.update({ lastLogin: new Date() });

    // Generate token
    const token = generateToken(user.id);

    // For faculty, also set session fields so faculty-auth protected routes accept this token
    if (user.userType === 'faculty') {
      try {
        const accessTokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);
        await user.update({ sessionToken: token, sessionExpires: accessTokenExpiry });
      } catch (e) {
        // Non-fatal: continue even if session fields fail to update
        console.warn('Failed to set faculty session fields on login:', e.message);
      }
    }

    // Prepare user data based on user type
    let userData = {
      id: user.id,
      email: user.email,
      userType: user.userType,
      firstName: user.firstName,
      lastName: user.lastName,
      lastLogin: user.lastLogin,
      universityId: user.universityId,
    };

    // Add faculty-specific data
    if (user.userType === 'faculty') {
      userData = {
        ...userData,
        facultyRole: user.facultyRole,
        employeeId: user.employeeId,
        departmentId: user.departmentId,
        universityId: user.universityId,
        assignedDepartments: user.assignedDepartments,
        canManageFaculty: user.canManageFaculty,
        personalNumber: user.personalNumber,
        address: user.address
      };
    } else {
      // Add student-specific data
      userData = {
        ...userData,
        universityCode: user.universityCode,
        universityId: user.universityId,
        department: user.department,
        departmentId: user.departmentId,
        year: user.year,
        rollNumber: user.rollNumber,
        studentId: user.studentId,
        admissionDate: user.admissionDate,
        scholarship: user.scholarship,
        totalFees: user.totalFees,
        payableFees: user.payableFees,
        paidAmount: user.paidAmount,
        semester: user.semester,
        hasBacklog: user.hasBacklog,
        backlogSubjects: user.backlogSubjects,
        dateOfBirth: user.dateOfBirth,
        personalNumber: user.personalNumber,
        parentNumber: user.parentNumber,
        address: user.address
      };
    }

    // Return user data with token
    res.json({
      message: 'Login successful',
      token,
      user: userData
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      error: 'Login failed',
      code: 'LOGIN_ERROR',
      details: error.message
    });
  }
};

// Get current user profile
const getProfile = async (req, res) => {
  try {
    const user = req.user;

    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        userType: user.userType,
        facultyRole: user.facultyRole,
        firstName: user.firstName,
        lastName: user.lastName,
        universityCode: user.universityCode,
        department: user.department,
        departmentId: user.departmentId,
        year: user.year,
        rollNumber: user.rollNumber,
        studentId: user.studentId,
        admissionDate: user.admissionDate,
        scholarship: user.scholarship,
        totalFees: user.totalFees,
        payableFees: user.payableFees,
        paidAmount: user.paidAmount,
        semester: user.semester,
        hasBacklog: user.hasBacklog,
        backlogSubjects: user.backlogSubjects,
        dateOfBirth: user.dateOfBirth,
        personalNumber: user.personalNumber,
        parentNumber: user.parentNumber,
        address: user.address,
        permissions: user.permissions || null,
        lastLogin: user.lastLogin,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get profile',
      code: 'PROFILE_ERROR'
    });
  }
};

// Update user profile
const updateProfile = async (req, res) => {
  try {
    const { 
      firstName, 
      lastName, 
      email, 
      semester, 
      hasBacklog, 
      backlogSubjects, 
      dob, 
      personalNumber, 
      parentNumber, 
      address,
      preferredCourseId,
    } = req.body;
    const user = req.user;

    // Check if email is being changed and if it's already taken
    if (email && email !== user.email) {
      const existingUser = await User.findOne({ where: { email } });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          error: 'Email already in use',
          code: 'EMAIL_EXISTS'
        });
      }
    }

    // Prepare update data (only include defined values)
    const updateData = {};
    if (firstName !== undefined) updateData.firstName = firstName;
    if (lastName !== undefined) updateData.lastName = lastName;
    if (email !== undefined) updateData.email = email;
    if (semester !== undefined) updateData.semester = semester;
    if (hasBacklog !== undefined) updateData.hasBacklog = hasBacklog;
    if (backlogSubjects !== undefined) updateData.backlogSubjects = backlogSubjects;
    if (dob !== undefined) updateData.dateOfBirth = dob ? new Date(dob) : null;
    if (personalNumber !== undefined) updateData.personalNumber = personalNumber;
    if (parentNumber !== undefined) updateData.parentNumber = parentNumber;
    if (address !== undefined) updateData.address = address;

    // Handle preferredCourseId only for faculty/HOD (not principal)
    if (preferredCourseId !== undefined) {
      if (user.userType !== 'faculty' || user.facultyRole === 'principal') {
        return res.status(403).json({
          success: false,
          error: 'Only faculty/HOD can set preferred subject',
          code: 'FORBIDDEN'
        });
      }
      const course = await Course.findByPk(preferredCourseId);
      if (!course || course.facultyId !== user.id) {
        return res.status(400).json({
          success: false,
          error: 'Invalid course selection',
          code: 'INVALID_COURSE'
        });
      }
      const perms = (user.permissions && typeof user.permissions === 'object') ? user.permissions : {};
      updateData.permissions = { ...perms, preferredCourseId: Number(preferredCourseId) };
    }

    // Update user
    await user.update(updateData);

    // Reload user to get updated data
    await user.reload();

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user.id,
        email: user.email,
        userType: user.userType,
        facultyRole: user.facultyRole,
        firstName: user.firstName,
        lastName: user.lastName,
        universityCode: user.universityCode,
        department: user.department,
        departmentId: user.departmentId,
        year: user.year,
        semester: user.semester,
        hasBacklog: user.hasBacklog,
        backlogSubjects: user.backlogSubjects,
        dateOfBirth: user.dateOfBirth,
        personalNumber: user.personalNumber,
        parentNumber: user.parentNumber,
        address: user.address,
        permissions: user.permissions || null,
      },
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update profile',
      code: 'UPDATE_PROFILE_ERROR',
      details: error.message
    });
  }
};

// Change password
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = req.user;

    // For users who must change password (first time login), current password might not be required
    if (!user.mustChangePassword) {
      // Verify current password for regular password changes
      const isCurrentPasswordValid = await user.comparePassword(currentPassword);
      if (!isCurrentPasswordValid) {
        return res.status(400).json({
          error: 'Current password is incorrect',
          code: 'INVALID_CURRENT_PASSWORD'
        });
      }
    }

    // Validate new password strength
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({
        error: 'New password must be at least 6 characters long',
        code: 'WEAK_PASSWORD'
      });
    }

    // Update password and clear temporary password fields
    const updateData = { 
      password: newPassword,
      mustChangePassword: false,
      tempPassword: null
    };

    await user.update(updateData);

    res.json({
      message: 'Password changed successfully',
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      error: 'Failed to change password',
      code: 'CHANGE_PASSWORD_ERROR'
    });
  }
};

// Force password change (for faculty with temporary passwords)
const forcePasswordChange = async (req, res) => {
  try {
    const { newPassword } = req.body;
    const user = req.user;

    // Ensure this is only for users who must change password
    if (!user.mustChangePassword) {
      return res.status(400).json({
        error: 'Password change not required',
        code: 'PASSWORD_CHANGE_NOT_REQUIRED'
      });
    }

    // Validate new password strength
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({
        error: 'New password must be at least 6 characters long',
        code: 'WEAK_PASSWORD'
      });
    }

    // Update password and clear temporary password fields
    const updateData = {
      password: newPassword,
      mustChangePassword: false,
      tempPassword: null
    };

    await user.update(updateData);

    // Update last login
    await user.update({ lastLogin: new Date() });

    // Generate new token for regular login
    const token = generateToken(user.id);

    // Prepare user data
    let userData = {
      id: user.id,
      email: user.email,
      userType: user.userType,
      firstName: user.firstName,
      lastName: user.lastName,
      lastLogin: user.lastLogin,
    };

    // Add faculty-specific data
    if (user.userType === 'faculty') {
      userData = {
        ...userData,
        facultyRole: user.facultyRole,
        employeeId: user.employeeId,
        departmentId: user.departmentId,
        universityId: user.universityId,
        assignedDepartments: user.assignedDepartments,
        canManageFaculty: user.canManageFaculty,
        personalNumber: user.personalNumber,
        address: user.address
      };
    }

    res.json({
      message: 'Password changed successfully. You are now logged in.',
      token,
      user: userData
    });
  } catch (error) {
    console.error('Force password change error:', error);
    res.status(500).json({
      error: 'Failed to change password',
      code: 'FORCE_PASSWORD_CHANGE_ERROR'
    });
  }
};

// Logout (client-side token invalidation)
const logout = async (req, res) => {
  try {
    // In a real application, you might want to implement token blacklisting
    // For now, we'll just send a success response
    res.json({
      message: 'Logout successful'
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      error: 'Logout failed',
      code: 'LOGOUT_ERROR'
    });
  }
};

module.exports = {
  register,
  login,
  getProfile,
  updateProfile,
  changePassword,
  forcePasswordChange,
  logout,
};
