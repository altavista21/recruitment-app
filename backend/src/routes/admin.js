const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

router.get('/dashboard', authenticate, authorize('admin', 'hr'), adminController.getDashboardStats);
router.get('/candidates', authenticate, authorize('admin', 'hr'), adminController.getAllCandidates);
router.get('/candidates/ranking', authenticate, authorize('admin', 'hr'), adminController.getCandidateRanking);
router.get('/candidates/export', authenticate, authorize('admin', 'hr'), adminController.exportCandidates);
router.get('/audit-logs', authenticate, authorize('admin'), adminController.getAuditLogs);

router.post('/users', authenticate, authorize('admin'), validate([
  body('email').isEmail().normalizeEmail().withMessage('Valid email required.'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
  body('first_name').trim().notEmpty().withMessage('First name required.'),
  body('last_name').trim().notEmpty().withMessage('Last name required.'),
  body('role').isIn(['admin', 'hr', 'candidate']).withMessage('Valid role required.'),
]), adminController.createUser);

module.exports = router;
