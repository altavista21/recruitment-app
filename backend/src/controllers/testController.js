const { Test, TestQuestion, TestAssignment, TestAnswer, Application, Job, User } = require('../models');
const { createAuditLog } = require('../middleware/auditLog');
const { createNotification } = require('../services/notificationService');
const { sendTestNotificationEmail } = require('../services/emailService');
const logger = require('../config/logger');

exports.createTest = async (req, res) => {
  try {
    const test = await Test.create({
      ...req.body,
      created_by: req.user.id,
    });
    await createAuditLog(req.user.id, 'TEST_CREATED', 'test', test.id, { title: test.title }, req);
    res.status(201).json({ test });
  } catch (error) {
    logger.error('Create test error:', error);
    res.status(500).json({ error: 'Failed to create test.' });
  }
};

exports.getTests = async (req, res) => {
  try {
    const { job_id, type } = req.query;
    const where = {};
    if (job_id) where.job_id = job_id;
    if (type) where.type = type;

    const tests = await Test.findAll({
      where,
      include: [
        { model: Job, as: 'job', attributes: ['id', 'title'] },
        { model: User, as: 'creator', attributes: ['id', 'first_name', 'last_name'] },
      ],
      order: [['created_at', 'DESC']],
    });
    res.json({ tests });
  } catch (error) {
    logger.error('Get tests error:', error);
    res.status(500).json({ error: 'Failed to fetch tests.' });
  }
};

exports.getTest = async (req, res) => {
  try {
    const test = await Test.findByPk(req.params.id, {
      include: [
        { model: TestQuestion, as: 'questions', order: [['order_index', 'ASC']] },
        { model: Job, as: 'job', attributes: ['id', 'title'] },
      ],
    });
    if (!test) return res.status(404).json({ error: 'Test not found.' });
    res.json({ test });
  } catch (error) {
    logger.error('Get test error:', error);
    res.status(500).json({ error: 'Failed to fetch test.' });
  }
};

exports.updateTest = async (req, res) => {
  try {
    const test = await Test.findByPk(req.params.id);
    if (!test) return res.status(404).json({ error: 'Test not found.' });
    await test.update(req.body);
    await createAuditLog(req.user.id, 'TEST_UPDATED', 'test', test.id, req.body, req);
    res.json({ test });
  } catch (error) {
    logger.error('Update test error:', error);
    res.status(500).json({ error: 'Failed to update test.' });
  }
};

exports.deleteTest = async (req, res) => {
  try {
    const test = await Test.findByPk(req.params.id);
    if (!test) return res.status(404).json({ error: 'Test not found.' });
    await createAuditLog(req.user.id, 'TEST_DELETED', 'test', test.id, { title: test.title }, req);
    await test.destroy();
    res.json({ message: 'Test deleted successfully.' });
  } catch (error) {
    logger.error('Delete test error:', error);
    res.status(500).json({ error: 'Failed to delete test.' });
  }
};

exports.addQuestion = async (req, res) => {
  try {
    const test = await Test.findByPk(req.params.id);
    if (!test) return res.status(404).json({ error: 'Test not found.' });

    const question = await TestQuestion.create({
      ...req.body,
      test_id: test.id,
      question_type: req.body.question_type || test.type,
    });
    res.status(201).json({ question });
  } catch (error) {
    logger.error('Add question error:', error);
    res.status(500).json({ error: 'Failed to add question.' });
  }
};

exports.updateQuestion = async (req, res) => {
  try {
    const question = await TestQuestion.findByPk(req.params.questionId);
    if (!question) return res.status(404).json({ error: 'Question not found.' });
    await question.update(req.body);
    res.json({ question });
  } catch (error) {
    logger.error('Update question error:', error);
    res.status(500).json({ error: 'Failed to update question.' });
  }
};

exports.deleteQuestion = async (req, res) => {
  try {
    const question = await TestQuestion.findByPk(req.params.questionId);
    if (!question) return res.status(404).json({ error: 'Question not found.' });
    await question.destroy();
    res.json({ message: 'Question deleted successfully.' });
  } catch (error) {
    logger.error('Delete question error:', error);
    res.status(500).json({ error: 'Failed to delete question.' });
  }
};

exports.addQuestionsBulk = async (req, res) => {
  try {
    const test = await Test.findByPk(req.params.id);
    if (!test) return res.status(404).json({ error: 'Test not found.' });

    const questions = req.body.questions.map((q, i) => ({
      ...q,
      test_id: test.id,
      question_type: q.question_type || test.type,
      order_index: q.order_index !== undefined ? q.order_index : i,
    }));

    const created = await TestQuestion.bulkCreate(questions);
    res.status(201).json({ questions: created });
  } catch (error) {
    logger.error('Bulk add questions error:', error);
    res.status(500).json({ error: 'Failed to add questions.' });
  }
};

exports.assignTest = async (req, res) => {
  try {
    const { application_id, test_id } = req.body;

    const application = await Application.findByPk(application_id, {
      include: [
        { model: Job, as: 'job' },
        { model: User, as: 'candidate' },
      ],
    });
    if (!application) return res.status(404).json({ error: 'Application not found.' });

    const test = await Test.findByPk(test_id);
    if (!test) return res.status(404).json({ error: 'Test not found.' });

    const existing = await TestAssignment.findOne({
      where: { application_id, test_id },
    });
    if (existing) return res.status(409).json({ error: 'Test already assigned.' });

    const assignment = await TestAssignment.create({
      application_id,
      test_id,
      status: 'pending',
    });

    await createNotification(application.candidate_id, 'New Test Assigned', `You have a new test: "${test.title}" for "${application.job.title}"`, 'info', '/dashboard');
    await sendTestNotificationEmail(application.candidate, test.title, application.job.title);
    await createAuditLog(req.user.id, 'TEST_ASSIGNED', 'test_assignment', assignment.id, { application_id, test_id }, req);

    res.status(201).json({ assignment });
  } catch (error) {
    logger.error('Assign test error:', error);
    res.status(500).json({ error: 'Failed to assign test.' });
  }
};

exports.getAssignment = async (req, res) => {
  try {
    const assignment = await TestAssignment.findByPk(req.params.id, {
      include: [
        {
          model: Test,
          as: 'test',
          include: [{
            model: TestQuestion,
            as: 'questions',
            attributes: { exclude: ['correct_answer'] },
          }],
        },
        {
          model: Application,
          as: 'application',
          include: [{ model: Job, as: 'job', attributes: ['id', 'title'] }],
        },
        { model: TestAnswer, as: 'answers' },
      ],
    });

    if (!assignment) return res.status(404).json({ error: 'Assignment not found.' });

    if (req.user.role === 'candidate') {
      const app = await Application.findByPk(assignment.application_id);
      if (app.candidate_id !== req.user.id) {
        return res.status(403).json({ error: 'Access denied.' });
      }
    }

    let questions = assignment.test.questions || [];
    if (assignment.test.randomize_questions && assignment.status === 'pending') {
      questions = [...questions].sort(() => Math.random() - 0.5);
    }

    const result = assignment.toJSON();
    result.test.questions = questions;

    res.json({ assignment: result });
  } catch (error) {
    logger.error('Get assignment error:', error);
    res.status(500).json({ error: 'Failed to fetch assignment.' });
  }
};

exports.startTest = async (req, res) => {
  try {
    const assignment = await TestAssignment.findByPk(req.params.id, {
      include: [{ model: Application, as: 'application' }],
    });
    if (!assignment) return res.status(404).json({ error: 'Assignment not found.' });
    if (assignment.application.candidate_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }
    if (assignment.status !== 'pending') {
      return res.status(400).json({ error: 'Test already started or completed.' });
    }

    assignment.status = 'in_progress';
    assignment.started_at = new Date();
    await assignment.save();

    res.json({ assignment });
  } catch (error) {
    logger.error('Start test error:', error);
    res.status(500).json({ error: 'Failed to start test.' });
  }
};

exports.submitAnswer = async (req, res) => {
  try {
    const { question_id, answer_text, selected_option, code_submission } = req.body;
    const assignment = await TestAssignment.findByPk(req.params.id, {
      include: [{ model: Application, as: 'application' }],
    });

    if (!assignment) return res.status(404).json({ error: 'Assignment not found.' });
    if (assignment.application.candidate_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }
    if (assignment.status !== 'in_progress') {
      return res.status(400).json({ error: 'Test not in progress.' });
    }

    const test = await Test.findByPk(assignment.test_id);
    const startTime = new Date(assignment.started_at).getTime();
    const now = Date.now();
    const elapsed = (now - startTime) / 60000;
    if (elapsed > test.duration_minutes + 1) {
      assignment.status = 'expired';
      await assignment.save();
      return res.status(400).json({ error: 'Test time has expired.' });
    }

    const question = await TestQuestion.findByPk(question_id);
    if (!question || question.test_id !== assignment.test_id) {
      return res.status(400).json({ error: 'Invalid question.' });
    }

    let existingAnswer = await TestAnswer.findOne({
      where: { assignment_id: assignment.id, question_id },
    });

    let isCorrect = null;
    let score = null;

    if (question.question_type === 'mcq' && selected_option) {
      const options = question.options || [];
      const correctOpt = options.find((o) => o.is_correct);
      isCorrect = correctOpt && correctOpt.label === selected_option;
      score = isCorrect ? question.points : 0;
    }

    if (existingAnswer) {
      await existingAnswer.update({ answer_text, selected_option, code_submission, is_correct: isCorrect, score });
    } else {
      existingAnswer = await TestAnswer.create({
        assignment_id: assignment.id,
        question_id,
        answer_text,
        selected_option,
        code_submission,
        is_correct: isCorrect,
        score,
      });
    }

    res.json({ answer: existingAnswer });
  } catch (error) {
    logger.error('Submit answer error:', error);
    res.status(500).json({ error: 'Failed to submit answer.' });
  }
};

exports.submitTest = async (req, res) => {
  try {
    const assignment = await TestAssignment.findByPk(req.params.id, {
      include: [
        { model: Application, as: 'application' },
        { model: TestAnswer, as: 'answers' },
        { model: Test, as: 'test' },
      ],
    });

    if (!assignment) return res.status(404).json({ error: 'Assignment not found.' });
    if (assignment.application.candidate_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }
    if (!['in_progress', 'pending'].includes(assignment.status)) {
      return res.status(400).json({ error: 'Test already submitted.' });
    }

    let totalScore = 0;
    let maxScore = 0;
    const questions = await TestQuestion.findAll({ where: { test_id: assignment.test_id } });

    for (const q of questions) {
      maxScore += q.points;
      const answer = assignment.answers.find((a) => a.question_id === q.id);
      if (answer && answer.score !== null) {
        totalScore += answer.score;
      }
    }

    assignment.status = 'completed';
    assignment.completed_at = new Date();
    assignment.score = totalScore;
    assignment.max_score = maxScore;

    if (req.body.tab_switches !== undefined) {
      assignment.tab_switches = req.body.tab_switches;
      if (req.body.tab_switches > 3) {
        assignment.is_flagged = true;
      }
    }

    await assignment.save();

    await createNotification(
      assignment.application.candidate_id,
      'Test Completed',
      `You completed "${assignment.test.title}". Score: ${totalScore}/${maxScore}`,
      'success',
      '/dashboard'
    );

    await createAuditLog(req.user.id, 'TEST_SUBMITTED', 'test_assignment', assignment.id, { score: totalScore, max_score: maxScore }, req);

    res.json({ assignment });
  } catch (error) {
    logger.error('Submit test error:', error);
    res.status(500).json({ error: 'Failed to submit test.' });
  }
};

exports.reportTabSwitch = async (req, res) => {
  try {
    const assignment = await TestAssignment.findByPk(req.params.id, {
      include: [{ model: Application, as: 'application' }],
    });
    if (!assignment) return res.status(404).json({ error: 'Assignment not found.' });
    if (assignment.application.candidate_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    assignment.tab_switches = (assignment.tab_switches || 0) + 1;
    if (assignment.tab_switches > 3) {
      assignment.is_flagged = true;
    }
    await assignment.save();

    res.json({ tab_switches: assignment.tab_switches, is_flagged: assignment.is_flagged });
  } catch (error) {
    logger.error('Report tab switch error:', error);
    res.status(500).json({ error: 'Failed to report tab switch.' });
  }
};
