const express = require('express');
const router = express.Router();
const { Notification } = require('../models');

// Public contact form endpoint
router.post('/contact', async (req, res) => {
  try {
    const { name, email, subject, message } = req.body || {};

    if (!name || !email || !subject || !message) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    const title = `[Contact] ${subject}`.slice(0, 120);
    const body = `From: ${name} <${email}>\n\n${message}`.slice(0, 5000);

    await Notification.create({
      senderId: null,
      recipientId: null,
      universityId: null,
      departmentId: null,
      year: null,
      targetRole: 'admin',
      type: 'contact',
      priority: 'medium',
      title,
      message: body,
      actionUrl: null,
      actionText: null,
      scheduledFor: null,
      expiresAt: null,
      isSent: true,
      sentAt: new Date(),
      isActive: true,
    });

    return res.status(201).json({ success: true, message: 'Message received. Our team will contact you shortly.' });
  } catch (error) {
    console.error('Public contact error:', error);
    return res.status(500).json({ success: false, message: 'Failed to submit message', error: error.message });
  }
});

module.exports = router;




