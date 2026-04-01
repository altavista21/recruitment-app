const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const testController = require('../controllers/testController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

// Test CRUD (admin/hr)
router.get('/', authenticate, authorize('admin', 'hr'), testController.getTests);
router.get('/:id', authenticate, testController.getTest);

router.post('/', authenticate, authorize('admin', 'hr'), validate([
  body('title').trim().notEmpty().withMessage('Title required.'),
  body('type').isIn(['mcq', 'essay', 'coding', 'psychotest']).withMessage('Invalid test type.'),
  body('duration_minutes').isInt({ min: 1 }).withMessage('Duration required.'),
]), testController.createTest);

router.put('/:id', authenticate, authorize('admin', 'hr'), testController.updateTest);
router.delete('/:id', authenticate, authorize('admin', 'hr'), testController.deleteTest);

// Questions
router.post('/:id/questions', authenticate, authorize('admin', 'hr'), validate([
  body('question_text').trim().notEmpty().withMessage('Question text required.'),
]), testController.addQuestion);

router.post('/:id/questions/bulk', authenticate, authorize('admin', 'hr'), validate([
  body('questions').isArray({ min: 1 }).withMessage('Questions array required.'),
]), testController.addQuestionsBulk);

router.put('/:id/questions/:questionId', authenticate, authorize('admin', 'hr'), testController.updateQuestion);
router.delete('/:id/questions/:questionId', authenticate, authorize('admin', 'hr'), testController.deleteQuestion);

// Test assignments
router.post('/assign', authenticate, authorize('admin', 'hr'), validate([
  body('application_id').isUUID().withMessage('Valid application ID required.'),
  body('test_id').isUUID().withMessage('Valid test ID required.'),
]), testController.assignTest);

router.get('/assignments/:id', authenticate, testController.getAssignment);
router.post('/assignments/:id/start', authenticate, authorize('candidate'), testController.startTest);

router.post('/assignments/:id/answer', authenticate, authorize('candidate'), validate([
  body('question_id').isUUID().withMessage('Valid question ID required.'),
]), testController.submitAnswer);

router.post('/assignments/:id/submit', authenticate, authorize('candidate'), testController.submitTest);
router.post('/assignments/:id/tab-switch', authenticate, authorize('candidate'), testController.reportTabSwitch);

module.exports = router;
