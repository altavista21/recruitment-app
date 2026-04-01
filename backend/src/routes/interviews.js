const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const interviewController = require('../controllers/interviewController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

router.get('/', authenticate, interviewController.getInterviews);

router.post('/', authenticate, authorize('admin', 'hr'), validate([
  body('application_id').isUUID().withMessage('Valid application ID required.'),
  body('scheduled_at').isISO8601().withMessage('Valid date required.'),
]), interviewController.scheduleInterview);

router.put('/:id', authenticate, authorize('admin', 'hr'), interviewController.updateInterview);

module.exports = router;
