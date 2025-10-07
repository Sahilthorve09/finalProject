const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');
const { authenticateToken, authLimiter } = require('../middleware/security');
const {
  validateRegister,
  validateLogin,
  validateUpdateProfile,
  validateChangePassword,
} = require('../middleware/validation');

// Public routes
router.post('/register', authLimiter, validateRegister, authController.register);
router.post('/login', authLimiter, validateLogin, authController.login);

// Protected routes (require authentication)
router.use(authenticateToken);

router.get('/profile', authController.getProfile);
router.put('/profile', validateUpdateProfile, authController.updateProfile);
router.put('/change-password', validateChangePassword, authController.changePassword);
router.post('/force-password-change', authController.forcePasswordChange);
router.post('/logout', authController.logout);

module.exports = router;
