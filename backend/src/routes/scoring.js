const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const scoringController = require('../controllers/scoringController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

router.get('/dashboard', authenticate, authorize('admin', 'hr'), scoringController.getScoringDashboard);
router.get('/pending', authenticate, authorize('admin', 'hr'), scoringController.getPendingGrading);
router.get('/assignments/:id', authenticate, authorize('admin', 'hr'), scoringController.getAssignmentScoring);

router.put('/answers/:answerId', authenticate, authorize('admin', 'hr'), validate([
  body('score').isFloat({ min: 0 }).withMessage('Valid score required.'),
]), scoringController.gradeAnswer);

module.exports = router;
