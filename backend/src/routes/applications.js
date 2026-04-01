const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const applicationController = require('../controllers/applicationController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

router.post('/', authenticate, authorize('candidate'), validate([
  body('job_id').isUUID().withMessage('Valid job ID required.'),
]), applicationController.apply);

router.get('/my', authenticate, authorize('candidate'), applicationController.getMyApplications);
router.get('/all', authenticate, authorize('admin', 'hr'), applicationController.getAllApplications);
router.get('/:id', authenticate, applicationController.getApplication);

router.put('/:id/status', authenticate, authorize('admin', 'hr'), validate([
  body('status').isIn(['applied', 'screening', 'testing', 'interview', 'offered', 'hired', 'rejected']).withMessage('Invalid status.'),
]), applicationController.updateApplicationStatus);

module.exports = router;
