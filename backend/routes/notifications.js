const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const { Notification, User, University, Department } = require('../models');
const { Op } = require('sequelize');
const BonafideService = require('../services/bonafideService');

// Get notifications for current user
router.get('/', authenticate, async (req, res) => {
  try {
    const { 
      type, 
      priority, 
      isRead, 
      page = 1, 
      limit = 20,
      startDate,
      endDate
    } = req.query;

    const user = req.user;
    const offset = (page - 1) * limit;

    // Build where clause for notifications targeted to this user
    let whereClause = {
      isActive: true,
      [Op.or]: [
        // Direct notifications to user
        { recipientId: user.id },
        // Broadcast notifications based on user's attributes
        {
          recipientId: null,
          [Op.and]: [
            // Target role matches or is 'all'
            { targetRole: { [Op.in]: [user.userType, 'all'] } },
            // University matches or is null (all universities)
            user.universityId ? 
              { universityId: { [Op.in]: [user.universityId, null] } } : 
              { universityId: null },
            // Department matches or is null (all departments) 
            user.departmentId ? 
              { departmentId: { [Op.in]: [user.departmentId, null] } } : 
              { departmentId: null },
            // Year matches or is null (all years)
            user.year ? 
              { year: { [Op.in]: [user.year, null] } } : 
              { year: null }
          ]
        }
      ]
    };

    // Apply additional filters
    if (type) whereClause.type = type;
    if (priority) whereClause.priority = priority;
    if (isRead !== undefined) whereClause.isRead = isRead === 'true';
    
    if (startDate || endDate) {
      whereClause.createdAt = {};
      if (startDate) whereClause.createdAt[Op.gte] = new Date(startDate);
      if (endDate) whereClause.createdAt[Op.lte] = new Date(endDate);
    }

    const notifications = await Notification.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'firstName', 'lastName', 'email', 'userType']
        },
        {
          model: University,
          as: 'university',
          attributes: ['id', 'name', 'code'],
          required: false
        },
        {
          model: Department,
          as: 'departmentInfo',
          attributes: ['id', 'name', 'code'],
          required: false
        }
      ],
      limit: parseInt(limit),
      offset: offset,
      order: [['createdAt', 'DESC']]
    });

    res.json({
      success: true,
      data: notifications.rows,
      pagination: {
        total: notifications.count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(notifications.count / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching notifications',
      error: error.message
    });
  }
});

// Get unread notifications count
router.get('/unread-count', authenticate, async (req, res) => {
  try {
    const user = req.user;

    const unreadCount = await Notification.count({
      where: {
        isActive: true,
        isRead: false,
        [Op.or]: [
          // Direct notifications to user
          { recipientId: user.id },
          // Broadcast notifications based on user's attributes
          {
            recipientId: null,
            [Op.and]: [
              { targetRole: { [Op.in]: [user.userType, 'all'] } },
              user.universityId ? 
                { universityId: { [Op.in]: [user.universityId, null] } } : 
                { universityId: null },
              user.departmentId ? 
                { departmentId: { [Op.in]: [user.departmentId, null] } } : 
                { departmentId: null },
              user.year ? 
                { year: { [Op.in]: [user.year, null] } } : 
                { year: null }
            ]
          }
        ]
      }
    });

    res.json({
      success: true,
      data: { unreadCount }
    });

  } catch (error) {
    console.error('Error fetching unread count:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching unread count',
      error: error.message
    });
  }
});

// Get sent notifications (for faculty/admin/students for query type) - MUST COME BEFORE /:id route
router.get('/sent', authenticate, async (req, res) => {
  // Students can only access their sent query notifications
  if (req.user.userType === 'student' && req.query.type !== 'query') {
    return res.status(403).json({
      success: false,
      message: 'Students can only access their sent query notifications'
    });
  }
  
  // Non-students need proper authorization
  if (req.user.userType !== 'student' && !['admin', 'faculty'].includes(req.user.userType)) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }
  try {
    const { 
      type, 
      priority, 
      targetRole,
      page = 1, 
      limit = 20,
      startDate,
      endDate
    } = req.query;

    const user = req.user;
    const offset = (page - 1) * limit;

    let whereClause = {
      senderId: user.id,
      isActive: true
    };

    // Apply additional filters
    if (type) whereClause.type = type;
    if (priority) whereClause.priority = priority;
    if (targetRole) whereClause.targetRole = targetRole;
    
    if (startDate || endDate) {
      whereClause.createdAt = {};
      if (startDate) whereClause.createdAt[Op.gte] = new Date(startDate);
      if (endDate) whereClause.createdAt[Op.lte] = new Date(endDate);
    }

    const notifications = await Notification.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'recipient',
          attributes: ['id', 'firstName', 'lastName', 'email'],
          required: false
        },
        {
          model: University,
          as: 'university',
          attributes: ['id', 'name', 'code'],
          required: false
        },
        {
          model: Department,
          as: 'departmentInfo',
          attributes: ['id', 'name', 'code'],
          required: false
        }
      ],
      limit: parseInt(limit),
      offset: offset,
      order: [['createdAt', 'DESC']]
    });

    res.json({
      success: true,
      data: notifications.rows,
      pagination: {
        total: notifications.count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(notifications.count / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching sent notifications:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching sent notifications',
      error: error.message
    });
  }
});

// Get queries for admin (queries sent TO admin by students)
router.get('/admin-queries', authenticate, async (req, res) => {
  // Temporarily removed authorize(['admin']) for debugging
  if (req.user.userType !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Admin access required',
      userType: req.user.userType
    });
  }
  try {
    console.log('Admin queries request from user:', req.user.userType, req.user.email);
    const { 
      priority, 
      isRead,
      page = 1, 
      limit = 50,
      startDate,
      endDate
    } = req.query;
    
    console.log('Query filters:', { priority, isRead, page, limit, startDate, endDate });

    const offset = (page - 1) * limit;

    let whereClause = {
      type: 'query',
      targetRole: 'admin',
      isActive: true
    };

    // Apply additional filters
    if (priority) whereClause.priority = priority;
    if (isRead !== undefined) whereClause.isRead = isRead === 'true';
    
    if (startDate || endDate) {
      whereClause.createdAt = {};
      if (startDate) whereClause.createdAt[Op.gte] = new Date(startDate);
      if (endDate) whereClause.createdAt[Op.lte] = new Date(endDate);
    }

    console.log('Where clause for admin queries:', whereClause);
    
    const notifications = await Notification.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'firstName', 'lastName', 'email', 'userType']
        },
        {
          model: University,
          as: 'university',
          attributes: ['id', 'name', 'code'],
          required: false
        },
        {
          model: Department,
          as: 'departmentInfo',
          attributes: ['id', 'name', 'code'],
          required: false
        }
      ],
      limit: parseInt(limit),
      offset: offset,
      order: [['createdAt', 'DESC']]
    });
    
    console.log('Found notifications:', notifications.count, notifications.rows.length);

    res.json({
      success: true,
      data: notifications.rows,
      pagination: {
        total: notifications.count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(notifications.count / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching admin queries:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching admin queries',
      error: error.message
    });
  }
});

// Get notification by ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const notificationId = req.params.id;
    const user = req.user;

    const notification = await Notification.findByPk(notificationId, {
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'firstName', 'lastName', 'email', 'userType']
        },
        {
          model: User,
          as: 'recipient',
          attributes: ['id', 'firstName', 'lastName', 'email'],
          required: false
        },
        {
          model: University,
          as: 'university',
          attributes: ['id', 'name', 'code'],
          required: false
        },
        {
          model: Department,
          as: 'departmentInfo',
          attributes: ['id', 'name', 'code'],
          required: false
        }
      ]
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    // Check if user can access this notification
    const canAccess = notification.recipientId === user.id ||
      (notification.recipientId === null &&
       (notification.targetRole === user.userType || notification.targetRole === 'all') &&
       (!notification.universityId || notification.universityId === user.universityId) &&
       (!notification.departmentId || notification.departmentId === user.departmentId) &&
       (!notification.year || notification.year === user.year));

    if (!canAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.json({
      success: true,
      data: notification
    });

  } catch (error) {
    console.error('Error fetching notification:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching notification',
      error: error.message
    });
  }
});

// Create notification
router.post('/', authenticate, async (req, res) => {
  try {
    const {
      recipientId,
      universityId,
      departmentId,
      year,
      targetRole = 'all',
      type,
      priority = 'medium',
      title,
      message,
      actionUrl,
      actionText,
      scheduledFor,
      expiresAt
    } = req.body;

    const user = req.user;

    // Validate required fields
    if (!type || !title || !message) {
      return res.status(400).json({
        success: false,
        message: 'Type, title, and message are required'
      });
    }

    // Permission checks
    if (user.userType === 'student') {
      // Students can only create query-type notifications to admin
      if (type !== 'query' || targetRole !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Students can only create query notifications to admin'
        });
      }
      // Students can only send to admin, not specific recipients
      if (recipientId) {
        return res.status(403).json({
          success: false,
          message: 'Students cannot send direct notifications to specific users'
        });
      }
    }

    // Faculty can only send to their own students or department
    if (user.userType === 'faculty') {
      // Allow faculty to send direct messages to:
      // - Students in their department (existing rule)
      // - HOD of their department
      // - Principal of their university
      if (recipientId) {
        // Permit recipients that satisfy one of the allowed roles
        const recipient = await User.findOne({ where: { id: recipientId } });
        if (!recipient) {
          return res.status(404).json({ success: false, message: 'Recipient not found' });
        }
        const isStudentInDept = recipient.userType === 'student' && recipient.departmentId === user.departmentId;
        const isHodSameDept = recipient.userType === 'faculty' && recipient.facultyRole === 'hod' && recipient.departmentId === user.departmentId;
        const isPrincipalSameUni = recipient.userType === 'faculty' && recipient.facultyRole === 'principal' && recipient.universityId === user.universityId;
        if (!isStudentInDept && !isHodSameDept && !isPrincipalSameUni) {
          return res.status(403).json({
            success: false,
            message: 'Faculty can only send direct messages to students in their department, the HOD of their department, or the university principal'
          });
        }
      } else {
        // Support shorthand: sendTo = 'principal' to auto-route to principal recipient
        if (req.body.sendTo === 'principal') {
          const principal = await User.findOne({
            where: { userType: 'faculty', facultyRole: 'principal', universityId: user.universityId, isActive: true }
          });
          if (!principal) {
            return res.status(400).json({ success: false, message: 'Principal account not found for this university' });
          }
          req.body.recipientId = principal.id;
        } else {
          // For broadcast messages, ensure it's within faculty's scope
          if (universityId && universityId !== user.universityId) {
            return res.status(403).json({
              success: false,
              message: 'Faculty can only send notifications within their university'
            });
          }
          if (departmentId && departmentId !== user.departmentId) {
            return res.status(403).json({
              success: false,
              message: 'Faculty can only send notifications within their department'
            });
          }
        }
      }
    }

    const resolvedRecipientId = req.body.recipientId || recipientId || null;

    const notificationData = {
      senderId: user.id,
      recipientId: resolvedRecipientId,
      universityId: universityId || user.universityId,
      departmentId: departmentId || (user.userType === 'faculty' ? user.departmentId : null),
      year,
      targetRole,
      type,
      priority,
      title,
      message,
      actionUrl,
      actionText,
      scheduledFor,
      expiresAt,
      isSent: scheduledFor ? false : true,
      sentAt: scheduledFor ? null : new Date()
    };

    const notification = await Notification.create(notificationData);

    // Auto-generate bonafide certificate if this is a bonafide request
    let certificateGenerated = false;
    if (user.userType === 'student' && type === 'query') {
      try {
        const certificate = await BonafideService.handleBonafideRequest(notification.id);
        if (certificate) {
          certificateGenerated = true;
          console.log(`✅ Auto-generated bonafide certificate ${certificate.certificateNumber} for notification ${notification.id}`);
        }
      } catch (certError) {
        console.error('Error auto-generating bonafide certificate:', certError);
        // Don't fail the notification creation if certificate generation fails
      }
    }

    const notificationWithDetails = await Notification.findByPk(notification.id, {
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'firstName', 'lastName', 'email', 'userType']
        },
        {
          model: User,
          as: 'recipient',
          attributes: ['id', 'firstName', 'lastName', 'email'],
          required: false
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: certificateGenerated 
        ? 'Query submitted successfully! A bonafide certificate has been automatically generated for you.'
        : 'Notification created successfully',
      data: notificationWithDetails,
      certificateGenerated: certificateGenerated
    });

  } catch (error) {
    console.error('Error creating notification:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating notification',
      error: error.message
    });
  }
});

// Update notification (PATCH method for partial updates)
router.patch('/:id', authenticate, async (req, res) => {
  try {
    const notificationId = req.params.id;
    const user = req.user;
    const updateData = req.body;

    const notification = await Notification.findByPk(notificationId);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    // Permission checks
    let canUpdate = false;
    
    if (user.userType === 'admin') {
      // Admin can update any notification
      canUpdate = true;
    } else if (notification.senderId === user.id) {
      // Users can update their own sent notifications
      canUpdate = true;
    } else {
      // Users can mark notifications addressed to them as read
      const canAccess = notification.recipientId === user.id ||
        (notification.recipientId === null &&
         (notification.targetRole === user.userType || notification.targetRole === 'all') &&
         (!notification.universityId || notification.universityId === user.universityId) &&
         (!notification.departmentId || notification.departmentId === user.departmentId) &&
         (!notification.year || notification.year === user.year));
      
      if (canAccess && updateData.isRead !== undefined) {
        canUpdate = true;
      }
    }

    if (!canUpdate) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // If marking as read and readAt is not set, add timestamp
    if (updateData.isRead === true && !notification.readAt) {
      updateData.readAt = new Date();
    }

    await notification.update(updateData);

    const updatedNotification = await Notification.findByPk(notificationId, {
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'firstName', 'lastName', 'email', 'userType']
        },
        {
          model: User,
          as: 'recipient',
          attributes: ['id', 'firstName', 'lastName', 'email'],
          required: false
        }
      ]
    });

    res.json({
      success: true,
      message: 'Notification updated successfully',
      data: updatedNotification
    });

  } catch (error) {
    console.error('Error updating notification:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating notification',
      error: error.message
    });
  }
});

// Mark notification as read
router.put('/:id/read', authenticate, async (req, res) => {
  try {
    const notificationId = req.params.id;
    const user = req.user;

    const notification = await Notification.findByPk(notificationId);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    // Check if user can access this notification
    const canAccess = notification.recipientId === user.id ||
      (notification.recipientId === null &&
       (notification.targetRole === user.userType || notification.targetRole === 'all') &&
       (!notification.universityId || notification.universityId === user.universityId) &&
       (!notification.departmentId || notification.departmentId === user.departmentId) &&
       (!notification.year || notification.year === user.year));

    if (!canAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    await notification.update({
      isRead: true,
      readAt: new Date()
    });

    res.json({
      success: true,
      message: 'Notification marked as read'
    });

  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({
      success: false,
      message: 'Error marking notification as read',
      error: error.message
    });
  }
});

// Mark all notifications as read
router.put('/mark-all-read', authenticate, async (req, res) => {
  try {
    const user = req.user;

    await Notification.update(
      { 
        isRead: true,
        readAt: new Date()
      },
      {
        where: {
          isActive: true,
          isRead: false,
          [Op.or]: [
            // Direct notifications to user
            { recipientId: user.id },
            // Broadcast notifications based on user's attributes
            {
              recipientId: null,
              [Op.and]: [
                { targetRole: { [Op.in]: [user.userType, 'all'] } },
                user.universityId ? 
                  { universityId: { [Op.in]: [user.universityId, null] } } : 
                  { universityId: null },
                user.departmentId ? 
                  { departmentId: { [Op.in]: [user.departmentId, null] } } : 
                  { departmentId: null },
                user.year ? 
                  { year: { [Op.in]: [user.year, null] } } : 
                  { year: null }
              ]
            }
          ]
        }
      }
    );

    res.json({
      success: true,
      message: 'All notifications marked as read'
    });

  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({
      success: false,
      message: 'Error marking all notifications as read',
      error: error.message
    });
  }
});

// Delete notification (Admin/Faculty can delete their own sent notifications)
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const notificationId = req.params.id;
    const user = req.user;

    const notification = await Notification.findByPk(notificationId);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    // Only sender or admin can delete
    if (notification.senderId !== user.id && user.userType !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only delete notifications you created.'
      });
    }

    await notification.update({ isActive: false });

    res.json({
      success: true,
      message: 'Notification deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting notification',
      error: error.message
    });
  }
});


module.exports = router;
