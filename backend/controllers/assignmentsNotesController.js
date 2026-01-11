const { Op } = require('sequelize');
const { Document, User, Enrollment, Course } = require('../models');

// Get Assignments & Notes for current student (grouped)
const getStudentMaterials = async (req, res) => {
  try {
    if (req.user.userType !== 'student') {
      return res.status(403).json({ success: false, message: 'Students only' });
    }

    // Fetch student's active enrollments with course info
    const enrollments = await Enrollment.findAll({
      where: { studentId: req.user.id, isActive: true },
      include: [{ model: Course, as: 'course', attributes: ['id', 'subjectId', 'departmentId', 'universityId'] }]
    });

    const courseIds = enrollments.map(e => e.courseId).filter(Boolean);
    const subjectIds = enrollments.map(e => e.course?.subjectId).filter(Boolean);
    const departmentId = req.user.departmentId || null;
    const universityId = req.user.universityId || null;

    const orVisibility = [
      { isPublic: true },
      { uploadedById: req.user.id },
    ];

    if (courseIds.length) {
      orVisibility.push({ associatedEntityType: 'Course', associatedEntityId: { [Op.in]: courseIds } });
    }
    if (subjectIds.length) {
      orVisibility.push({ associatedEntityType: 'Subject', associatedEntityId: { [Op.in]: subjectIds } });
    }
    if (departmentId) {
      orVisibility.push({ associatedEntityType: 'Department', associatedEntityId: departmentId });
    }
    if (universityId) {
      orVisibility.push({ associatedEntityType: 'University', associatedEntityId: universityId });
    }

    const docs = await Document.findAll({
      where: {
        isActive: true,
        category: { [Op.in]: ['assignment', 'study_material'] },
        [Op.or]: orVisibility
      },
      order: [['createdAt', 'DESC']],
      include: [{ model: User, as: 'uploadedBy', attributes: ['id', 'firstName', 'lastName', 'userType'] }]
    });

    const assignments = [];
    const notes = [];
    for (const d of docs) {
      const base = {
        id: d.id,
        title: d.originalName,
        category: d.category,
        description: d.description,
        tags: d.tags,
        fileUrl: d.getFileUrl(),
        uploadedAt: d.createdAt,
        uploadedBy: d.uploadedBy,
        associatedEntityType: d.associatedEntityType,
        associatedEntityId: d.associatedEntityId,
        isPublic: d.isPublic,
        isExpired: d.isExpired(),
      };
      if (d.category === 'assignment') assignments.push(base);
      if (d.category === 'study_material') notes.push(base);
    }

    return res.json({ success: true, data: { assignments, notes } });
  } catch (err) {
    console.error('Error fetching student materials:', err);
    return res.status(500).json({ success: false, message: 'Error fetching materials', error: err.message });
  }
};

// Get materials for a course (faculty/admin)
const getCourseMaterials = async (req, res) => {
  try {
    const { courseId } = req.params;
    if (!courseId) return res.status(400).json({ success: false, message: 'courseId is required' });

    const course = await Course.findByPk(courseId);
    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });

    // Simple permission: creator faculty of course or admin/principal/hod
    const isPrivileged = req.user.userType === 'admin' || ['principal', 'hod'].includes(req.user.facultyRole);
    if (req.user.userType === 'faculty' && !isPrivileged && course.facultyId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not allowed for this course' });
    }

    const docs = await Document.findAll({
      where: {
        isActive: true,
        category: { [Op.in]: ['assignment', 'study_material'] },
        associatedEntityType: 'Course',
        associatedEntityId: course.id,
      },
      order: [['createdAt', 'DESC']],
      include: [{ model: User, as: 'uploadedBy', attributes: ['id', 'firstName', 'lastName', 'userType'] }]
    });

    const assignments = docs.filter(d => d.category === 'assignment');
    const notes = docs.filter(d => d.category === 'study_material');

    return res.json({ success: true, data: { assignments, notes } });
  } catch (err) {
    console.error('Error fetching course materials:', err);
    return res.status(500).json({ success: false, message: 'Error fetching materials', error: err.message });
  }
};

module.exports = {
  getStudentMaterials,
  getCourseMaterials,
};
