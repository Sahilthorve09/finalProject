const { University, Department } = require('../models');
const { Op } = require('sequelize');

// Get all universities
const getAllUniversities = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      search,
      isActive
    } = req.query;
    
    const offset = (page - 1) * limit;
    const where = {};
    
    // Only filter by isActive if the query param is provided
    if (typeof isActive !== 'undefined') {
      const normalized = String(isActive).toLowerCase();
      if (normalized === 'true' || normalized === '1') where.isActive = true;
      else if (normalized === 'false' || normalized === '0') where.isActive = false;
    } else {
      // Default to active universities
      where.isActive = true;
    }
    
    if (search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { code: { [Op.like]: `%${search}%` } },
        { location: { [Op.like]: `%${search}%` } }
      ];
    }
    
    const { count, rows: universities } = await University.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['name', 'ASC']],
      include: [{
        model: Department,
        as: 'departments',
        attributes: ['id', 'name', 'code', 'isActive'],
        where: { isActive: true },
        required: false
      }]
    });
    
    res.json({
      success: true,
      universities,
      pagination: {
        total: count,
        pages: Math.ceil(count / limit),
        currentPage: parseInt(page),
        limit: parseInt(limit),
      }
    });
  } catch (error) {
    console.error('Get universities error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch universities'
    });
  }
};

// Get university by ID
const getUniversityById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const university = await University.findByPk(id, {
      include: [{
        model: Department,
        as: 'departments',
        where: { isActive: true },
        required: false,
        order: [['name', 'ASC']]
      }]
    });
    
    if (!university) {
      return res.status(404).json({
        success: false,
        error: 'University not found'
      });
    }
    
    res.json({
      success: true,
      university
    });
  } catch (error) {
    console.error('Get university by ID error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch university'
    });
  }
};

// Get all departments for a university
const getDepartmentsByUniversity = async (req, res) => {
  try {
    const { universityId } = req.params;
    const { isActive } = req.query;
    
    const where = { universityId };
    // Only filter by isActive if provided; default to active departments
    if (typeof isActive !== 'undefined') {
      const normalized = String(isActive).toLowerCase();
      if (normalized === 'true' || normalized === '1') where.isActive = true;
      else if (normalized === 'false' || normalized === '0') where.isActive = false;
    } else {
      where.isActive = true;
    }
    
    const departments = await Department.findAll({
      where,
      order: [['name', 'ASC']],
      include: [{
        model: University,
        as: 'university',
        attributes: ['id', 'name', 'code']
      }]
    });
    
    res.json({
      success: true,
      departments
    });
  } catch (error) {
    console.error('Get departments by university error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch departments'
    });
  }
};

// Get department by ID
const getDepartmentById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const department = await Department.findByPk(id, {
      include: [{
        model: University,
        as: 'university',
        attributes: ['id', 'name', 'code', 'location']
      }]
    });
    
    if (!department) {
      return res.status(404).json({
        success: false,
        error: 'Department not found'
      });
    }
    
    res.json({
      success: true,
      department
    });
  } catch (error) {
    console.error('Get department by ID error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch department'
    });
  }
};

// Create new university (Admin only)
const createUniversity = async (req, res) => {
  try {
    const universityData = req.body;
    
    const university = await University.create(universityData);
    
    res.status(201).json({
      success: true,
      message: 'University created successfully',
      university
    });
  } catch (error) {
    console.error('Create university error:', error);
    
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({
        success: false,
        error: 'University with this name or code already exists'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to create university'
    });
  }
};

// Create new department (Admin only)
const createDepartment = async (req, res) => {
  try {
    const departmentData = req.body;
    
    // Verify university exists
    const university = await University.findByPk(departmentData.universityId);
    if (!university) {
      return res.status(400).json({
        success: false,
        error: 'University not found'
      });
    }
    
    const department = await Department.create(departmentData);
    
    // Fetch with university info
    const createdDepartment = await Department.findByPk(department.id, {
      include: [{
        model: University,
        as: 'university',
        attributes: ['id', 'name', 'code', 'location']
      }]
    });
    
    res.status(201).json({
      success: true,
      message: 'Department created successfully',
      department: createdDepartment
    });
  } catch (error) {
    console.error('Create department error:', error);
    
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({
        success: false,
        error: 'Department with this name or code already exists in this university'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to create department'
    });
  }
};

// Update university (Admin only)
const updateUniversity = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    const university = await University.findByPk(id);
    if (!university) {
      return res.status(404).json({
        success: false,
        error: 'University not found'
      });
    }
    
    await university.update(updates);
    
    res.json({
      success: true,
      message: 'University updated successfully',
      university
    });
  } catch (error) {
    console.error('Update university error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update university'
    });
  }
};

// Update department (Admin only)
const updateDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    const department = await Department.findByPk(id);
    if (!department) {
      return res.status(404).json({
        success: false,
        error: 'Department not found'
      });
    }
    
    await department.update(updates);
    
    // Fetch with university info
    const updatedDepartment = await Department.findByPk(id, {
      include: [{
        model: University,
        as: 'university',
        attributes: ['id', 'name', 'code', 'location']
      }]
    });
    
    res.json({
      success: true,
      message: 'Department updated successfully',
      department: updatedDepartment
    });
  } catch (error) {
    console.error('Update department error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update department'
    });
  }
};

module.exports = {
  getAllUniversities,
  getUniversityById,
  getDepartmentsByUniversity,
  getDepartmentById,
  createUniversity,
  createDepartment,
  updateUniversity,
  updateDepartment
};
