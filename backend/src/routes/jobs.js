const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const jobController = require('../controllers/jobController');
const { authenticate, authorize, optionalAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');

router.get('/', optionalAuth, jobController.getJobs);
router.get('/:id', optionalAuth, jobController.getJob);

router.post('/', authenticate, authorize('admin', 'hr'), validate([
  body('title').trim().notEmpty().withMessage('Title required.'),
  body('description').trim().notEmpty().withMessage('Description required.'),
]), jobController.createJob);

router.put('/:id', authenticate, authorize('admin', 'hr'), jobController.updateJob);
router.delete('/:id', authenticate, authorize('admin', 'hr'), jobController.deleteJob);
router.get('/:id/applicants', authenticate, authorize('admin', 'hr'), jobController.getJobApplicants);

module.exports = router;
