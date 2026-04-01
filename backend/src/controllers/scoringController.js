const { TestAssignment, TestAnswer, TestQuestion, Test, Application, Job, User, CandidateProfile } = require('../models');
const { createAuditLog } = require('../middleware/auditLog');
const { createNotification } = require('../services/notificationService');
const logger = require('../config/logger');

exports.getAssignmentScoring = async (req, res) => {
  try {
    const assignment = await TestAssignment.findByPk(req.params.id, {
      include: [
        {
          model: Test,
          as: 'test',
          include: [{ model: TestQuestion, as: 'questions' }],
        },
        { model: TestAnswer, as: 'answers', include: [{ model: TestQuestion, as: 'question' }] },
        {
          model: Application,
          as: 'application',
          include: [
            { model: Job, as: 'job', attributes: ['id', 'title'] },
            {
              model: User,
              as: 'candidate',
              attributes: ['id', 'first_name', 'last_name', 'email'],
            },
          ],
        },
      ],
    });

    if (!assignment) return res.status(404).json({ error: 'Assignment not found.' });
    res.json({ assignment });
  } catch (error) {
    logger.error('Get assignment scoring error:', error);
    res.status(500).json({ error: 'Failed to fetch scoring.' });
  }
};

exports.gradeAnswer = async (req, res) => {
  try {
    const { score, feedback } = req.body;
    const answer = await TestAnswer.findByPk(req.params.answerId);
    if (!answer) return res.status(404).json({ error: 'Answer not found.' });

    const question = await TestQuestion.findByPk(answer.question_id);
    if (score > question.points) {
      return res.status(400).json({ error: `Score cannot exceed ${question.points} points.` });
    }

    answer.score = score;
    answer.feedback = feedback;
    answer.graded_by = req.user.id;
    answer.is_correct = score > 0;
    await answer.save();

    const assignment = await TestAssignment.findByPk(answer.assignment_id, {
      include: [{ model: TestAnswer, as: 'answers' }],
    });

    const allAnswers = assignment.answers;
    const allGraded = allAnswers.every((a) => a.score !== null);
    if (allGraded) {
      const totalScore = allAnswers.reduce((sum, a) => sum + (a.score || 0), 0);
      assignment.score = totalScore;
      assignment.status = 'graded';
      await assignment.save();
    }

    await createAuditLog(req.user.id, 'ANSWER_GRADED', 'test_answer', answer.id, { score, feedback }, req);

    res.json({ answer });
  } catch (error) {
    logger.error('Grade answer error:', error);
    res.status(500).json({ error: 'Failed to grade answer.' });
  }
};

exports.getScoringDashboard = async (req, res) => {
  try {
    const { job_id } = req.query;
    const where = {};

    const applicationWhere = {};
    if (job_id) applicationWhere.job_id = job_id;

    const assignments = await TestAssignment.findAll({
      where: { status: ['completed', 'graded'] },
      include: [
        { model: Test, as: 'test', attributes: ['id', 'title', 'type', 'total_points'] },
        {
          model: Application,
          as: 'application',
          where: applicationWhere,
          include: [
            { model: Job, as: 'job', attributes: ['id', 'title'] },
            {
              model: User,
              as: 'candidate',
              attributes: ['id', 'first_name', 'last_name', 'email'],
            },
          ],
        },
      ],
      order: [['score', 'DESC']],
    });

    res.json({ assignments });
  } catch (error) {
    logger.error('Get scoring dashboard error:', error);
    res.status(500).json({ error: 'Failed to fetch scoring dashboard.' });
  }
};

exports.getPendingGrading = async (req, res) => {
  try {
    const assignments = await TestAssignment.findAll({
      where: { status: 'completed' },
      include: [
        { model: Test, as: 'test', where: { type: ['essay', 'coding'] } },
        {
          model: Application,
          as: 'application',
          include: [
            { model: Job, as: 'job', attributes: ['id', 'title'] },
            { model: User, as: 'candidate', attributes: ['id', 'first_name', 'last_name', 'email'] },
          ],
        },
        {
          model: TestAnswer,
          as: 'answers',
          where: { score: null },
          required: true,
        },
      ],
    });

    res.json({ assignments });
  } catch (error) {
    logger.error('Get pending grading error:', error);
    res.status(500).json({ error: 'Failed to fetch pending grading.' });
  }
};
