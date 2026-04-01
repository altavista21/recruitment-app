const { Application, Job, User, CandidateProfile, TestAssignment, Test } = require('../models');
const { createAuditLog } = require('../middleware/auditLog');
const { createNotification } = require('../services/notificationService');
const { sendApplicationStatusEmail } = require('../services/emailService');
const logger = require('../config/logger');

exports.apply = async (req, res) => {
  try {
    const { job_id, cover_letter } = req.body;

    const job = await Job.findByPk(job_id);
    if (!job || job.status !== 'open') {
      return res.status(400).json({ error: 'Job is not available for applications.' });
    }

    if (job.deadline && new Date(job.deadline) < new Date()) {
      return res.status(400).json({ error: 'Application deadline has passed.' });
    }

    const existing = await Application.findOne({
      where: { candidate_id: req.user.id, job_id },
    });
    if (existing) {
      return res.status(409).json({ error: 'You have already applied for this job.' });
    }

    const application = await Application.create({
      candidate_id: req.user.id,
      job_id,
      cover_letter,
      status: 'applied',
    });

    await createAuditLog(req.user.id, 'APPLICATION_SUBMITTED', 'application', application.id, { job_id }, req);
    await createNotification(req.user.id, 'Application Submitted', `Your application for "${job.title}" has been submitted.`, 'success', '/dashboard');

    res.status(201).json({ application });
  } catch (error) {
    logger.error('Apply error:', error);
    res.status(500).json({ error: 'Failed to submit application.' });
  }
};

exports.getMyApplications = async (req, res) => {
  try {
    const applications = await Application.findAll({
      where: { candidate_id: req.user.id },
      include: [
        { model: Job, as: 'job' },
        {
          model: TestAssignment,
          as: 'test_assignments',
          include: [{ model: Test, as: 'test', attributes: ['id', 'title', 'type', 'duration_minutes'] }],
        },
      ],
      order: [['created_at', 'DESC']],
    });
    res.json({ applications });
  } catch (error) {
    logger.error('Get my applications error:', error);
    res.status(500).json({ error: 'Failed to fetch applications.' });
  }
};

exports.getApplication = async (req, res) => {
  try {
    const where = { id: req.params.id };
    if (req.user.role === 'candidate') {
      where.candidate_id = req.user.id;
    }

    const application = await Application.findOne({
      where,
      include: [
        { model: Job, as: 'job' },
        {
          model: User,
          as: 'candidate',
          attributes: ['id', 'first_name', 'last_name', 'email'],
          include: [{ model: CandidateProfile, as: 'profile' }],
        },
        {
          model: TestAssignment,
          as: 'test_assignments',
          include: [{ model: Test, as: 'test' }],
        },
      ],
    });

    if (!application) return res.status(404).json({ error: 'Application not found.' });
    res.json({ application });
  } catch (error) {
    logger.error('Get application error:', error);
    res.status(500).json({ error: 'Failed to fetch application.' });
  }
};

exports.updateApplicationStatus = async (req, res) => {
  try {
    const { status, notes } = req.body;
    const application = await Application.findByPk(req.params.id, {
      include: [
        { model: Job, as: 'job' },
        { model: User, as: 'candidate' },
      ],
    });

    if (!application) return res.status(404).json({ error: 'Application not found.' });

    application.status = status;
    if (notes) application.notes = notes;
    await application.save();

    await createAuditLog(req.user.id, 'APPLICATION_STATUS_UPDATED', 'application', application.id, { status, notes }, req);
    await createNotification(application.candidate_id, 'Application Update', `Your application for "${application.job.title}" status: ${status}`, status === 'rejected' ? 'warning' : 'success', '/dashboard');
    await sendApplicationStatusEmail(application.candidate, application.job.title, status);

    res.json({ application });
  } catch (error) {
    logger.error('Update status error:', error);
    res.status(500).json({ error: 'Failed to update application status.' });
  }
};

exports.getAllApplications = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, job_id } = req.query;
    const offset = (page - 1) * limit;
    const where = {};
    if (status) where.status = status;
    if (job_id) where.job_id = job_id;

    const { rows: applications, count: total } = await Application.findAndCountAll({
      where,
      include: [
        { model: Job, as: 'job', attributes: ['id', 'title', 'department'] },
        {
          model: User,
          as: 'candidate',
          attributes: ['id', 'first_name', 'last_name', 'email'],
          include: [{ model: CandidateProfile, as: 'profile' }],
        },
      ],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      applications,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    logger.error('Get all applications error:', error);
    res.status(500).json({ error: 'Failed to fetch applications.' });
  }
};
