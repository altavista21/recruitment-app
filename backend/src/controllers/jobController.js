const { Op } = require('sequelize');
const { Job, Application, User, Test, CandidateProfile } = require('../models');
const { createAuditLog } = require('../middleware/auditLog');
const logger = require('../config/logger');

exports.createJob = async (req, res) => {
  try {
    const job = await Job.create({
      ...req.body,
      created_by: req.user.id,
    });
    await createAuditLog(req.user.id, 'JOB_CREATED', 'job', job.id, { title: job.title }, req);
    res.status(201).json({ job });
  } catch (error) {
    logger.error('Create job error:', error);
    res.status(500).json({ error: 'Failed to create job.' });
  }
};

exports.getJobs = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, status, department, type } = req.query;
    const offset = (page - 1) * limit;
    const where = {};

    if (req.user && ['admin', 'hr'].includes(req.user.role)) {
      if (status) where.status = status;
    } else {
      where.status = 'open';
    }

    if (search) {
      where[Op.or] = [
        { title: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } },
        { department: { [Op.iLike]: `%${search}%` } },
      ];
    }
    if (department) where.department = department;
    if (type) where.employment_type = type;

    const { rows: jobs, count: total } = await Job.findAndCountAll({
      where,
      include: [{ model: User, as: 'creator', attributes: ['id', 'first_name', 'last_name'] }],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      jobs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    logger.error('Get jobs error:', error);
    res.status(500).json({ error: 'Failed to fetch jobs.' });
  }
};

exports.getJob = async (req, res) => {
  try {
    const job = await Job.findByPk(req.params.id, {
      include: [
        { model: User, as: 'creator', attributes: ['id', 'first_name', 'last_name'] },
        { model: Test, as: 'tests', attributes: ['id', 'title', 'type', 'duration_minutes'] },
      ],
    });
    if (!job) return res.status(404).json({ error: 'Job not found.' });
    res.json({ job });
  } catch (error) {
    logger.error('Get job error:', error);
    res.status(500).json({ error: 'Failed to fetch job.' });
  }
};

exports.updateJob = async (req, res) => {
  try {
    const job = await Job.findByPk(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found.' });

    await job.update(req.body);
    await createAuditLog(req.user.id, 'JOB_UPDATED', 'job', job.id, req.body, req);
    res.json({ job });
  } catch (error) {
    logger.error('Update job error:', error);
    res.status(500).json({ error: 'Failed to update job.' });
  }
};

exports.deleteJob = async (req, res) => {
  try {
    const job = await Job.findByPk(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found.' });

    await createAuditLog(req.user.id, 'JOB_DELETED', 'job', job.id, { title: job.title }, req);
    await job.destroy();
    res.json({ message: 'Job deleted successfully.' });
  } catch (error) {
    logger.error('Delete job error:', error);
    res.status(500).json({ error: 'Failed to delete job.' });
  }
};

exports.getJobApplicants = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const offset = (page - 1) * limit;
    const where = { job_id: req.params.id };
    if (status) where.status = status;

    const { rows: applications, count: total } = await Application.findAndCountAll({
      where,
      include: [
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
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    logger.error('Get applicants error:', error);
    res.status(500).json({ error: 'Failed to fetch applicants.' });
  }
};
