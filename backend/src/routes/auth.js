const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');

router.post('/register', validate([
  body('email').isEmail().normalizeEmail().withMessage('Valid email required.'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
  body('first_name').trim().notEmpty().withMessage('First name required.'),
  body('last_name').trim().notEmpty().withMessage('Last name required.'),
]), authController.register);

router.post('/login', validate([
  body('email').isEmail().normalizeEmail().withMessage('Valid email required.'),
  body('password').notEmpty().withMessage('Password required.'),
]), authController.login);

router.post('/logout', authenticate, authController.logout);
router.post('/refresh', authController.refreshToken);
router.get('/verify-email/:token', authController.verifyEmail);
router.get('/me', authenticate, authController.getMe);

router.post('/change-password', authenticate, validate([
  body('current_password').notEmpty().withMessage('Current password required.'),
  body('new_password').isLength({ min: 8 }).withMessage('New password must be at least 8 characters.'),
]), authController.changePassword);

module.exports = router;
