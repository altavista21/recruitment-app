const { Op } = require('sequelize');
const { User, CandidateProfile, Application, Job, TestAssignment, Test, AuditLog, Notification } = require('../models');
const { createObjectCsvStringifier } = require('csv-writer');
const sequelize = require('../config/database');
const logger = require('../config/logger');

exports.getDashboardStats = async (req, res) => {
  try {
    const [totalCandidates, totalJobs, totalApplications, openJobs] = await Promise.all([
      User.count({ where: { role: 'candidate' } }),
      Job.count(),
      Application.count(),
      Job.count({ where: { status: 'open' } }),
    ]);

    const applicationsByStatus = await Application.findAll({
      attributes: ['status', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
      group: ['status'],
      raw: true,
    });

    const recentApplications = await Application.findAll({
      include: [
        { model: Job, as: 'job', attributes: ['id', 'title'] },
        { model: User, as: 'candidate', attributes: ['id', 'first_name', 'last_name', 'email'] },
      ],
      order: [['created_at', 'DESC']],
      limit: 10,
    });

    res.json({
      stats: {
        totalCandidates,
        totalJobs,
        totalApplications,
        openJobs,
        applicationsByStatus,
      },
      recentApplications,
    });
  } catch (error) {
    logger.error('Dashboard stats error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard stats.' });
  }
};

exports.getAllCandidates = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, skill } = req.query;
    const offset = (page - 1) * limit;

    const userWhere = { role: 'candidate' };
    if (search) {
      userWhere[Op.or] = [
        { first_name: { [Op.iLike]: `%${search}%` } },
        { last_name: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const profileWhere = {};
    if (skill) {
      profileWhere.skills = { [Op.contains]: [skill] };
    }

    const { rows: candidates, count: total } = await User.findAndCountAll({
      where: userWhere,
      include: [{
        model: CandidateProfile,
        as: 'profile',
        where: Object.keys(profileWhere).length > 0 ? profileWhere : undefined,
        required: Object.keys(profileWhere).length > 0,
      }],
      attributes: { exclude: ['password', 'refresh_token', 'verification_token'] },
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      candidates,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    logger.error('Get candidates error:', error);
    res.status(500).json({ error: 'Failed to fetch candidates.' });
  }
};

exports.getCandidateRanking = async (req, res) => {
  try {
    const { job_id } = req.query;
    const where = {};
    if (job_id) where.job_id = job_id;

    const applications = await Application.findAll({
      where,
      include: [
        { model: User, as: 'candidate', attributes: ['id', 'first_name', 'last_name', 'email'] },
        { model: Job, as: 'job', attributes: ['id', 'title'] },
        {
          model: TestAssignment,
          as: 'test_assignments',
          include: [{ model: Test, as: 'test', attributes: ['id', 'title', 'type', 'total_points'] }],
        },
      ],
    });

    const ranked = applications.map((app) => {
      const assignments = app.test_assignments || [];
      const totalScore = assignments.reduce((sum, a) => sum + (a.score || 0), 0);
      const maxScore = assignments.reduce((sum, a) => sum + (a.max_score || 0), 0);
      const percentage = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
      return {
        application_id: app.id,
        candidate: app.candidate,
        job: app.job,
        status: app.status,
        total_score: totalScore,
        max_score: maxScore,
        percentage: Math.round(percentage * 100) / 100,
        tests_completed: assignments.filter((a) => ['completed', 'graded'].includes(a.status)).length,
        tests_total: assignments.length,
        flagged: assignments.some((a) => a.is_flagged),
      };
    });

    ranked.sort((a, b) => b.percentage - a.percentage);

    res.json({ ranking: ranked });
  } catch (error) {
    logger.error('Get ranking error:', error);
    res.status(500).json({ error: 'Failed to fetch ranking.' });
  }
};

exports.exportCandidates = async (req, res) => {
  try {
    const { job_id } = req.query;
    const where = {};
    if (job_id) where.job_id = job_id;

    const applications = await Application.findAll({
      where,
      include: [
        {
          model: User,
          as: 'candidate',
          attributes: ['id', 'first_name', 'last_name', 'email'],
          include: [{ model: CandidateProfile, as: 'profile' }],
        },
        { model: Job, as: 'job', attributes: ['id', 'title'] },
        { model: TestAssignment, as: 'test_assignments' },
      ],
    });

    const csvStringifier = createObjectCsvStringifier({
      header: [
        { id: 'name', title: 'Name' },
        { id: 'email', title: 'Email' },
        { id: 'job', title: 'Job Position' },
        { id: 'status', title: 'Status' },
        { id: 'skills', title: 'Skills' },
        { id: 'experience', title: 'Experience (Years)' },
        { id: 'education', title: 'Education' },
        { id: 'score', title: 'Test Score' },
        { id: 'applied_at', title: 'Applied At' },
      ],
    });

    const records = applications.map((app) => ({
      name: `${app.candidate.first_name} ${app.candidate.last_name}`,
      email: app.candidate.email,
      job: app.job.title,
      status: app.status,
      skills: app.candidate.profile ? (app.candidate.profile.skills || []).join(', ') : '',
      experience: app.candidate.profile ? app.candidate.profile.experience_years : '',
      education: app.candidate.profile ? app.candidate.profile.education : '',
      score: app.test_assignments ? app.test_assignments.reduce((s, a) => s + (a.score || 0), 0) : 0,
      applied_at: app.created_at ? new Date(app.created_at).toISOString() : '',
    }));

    const csvContent = csvStringifier.getHeaderString() + csvStringifier.stringifyRecords(records);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=candidates.csv');
    res.send(csvContent);
  } catch (error) {
    logger.error('Export candidates error:', error);
    res.status(500).json({ error: 'Failed to export candidates.' });
  }
};

exports.getAuditLogs = async (req, res) => {
  try {
    const { page = 1, limit = 20, action, user_id } = req.query;
    const offset = (page - 1) * limit;
    const where = {};
    if (action) where.action = action;
    if (user_id) where.user_id = user_id;

    const { rows: logs, count: total } = await AuditLog.findAndCountAll({
      where,
      include: [{ model: User, as: 'user', attributes: ['id', 'first_name', 'last_name', 'email'] }],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      logs,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    logger.error('Get audit logs error:', error);
    res.status(500).json({ error: 'Failed to fetch audit logs.' });
  }
};

exports.createUser = async (req, res) => {
  try {
    const { email, password, first_name, last_name, role } = req.body;

    const existing = await User.findOne({ where: { email } });
    if (existing) return res.status(409).json({ error: 'Email already registered.' });

    const user = await User.create({
      email,
      password,
      first_name,
      last_name,
      role,
      email_verified: true,
    });

    if (role === 'candidate') {
      await CandidateProfile.create({ user_id: user.id });
    }

    res.status(201).json({ user: user.toJSON() });
  } catch (error) {
    logger.error('Create user error:', error);
    res.status(500).json({ error: 'Failed to create user.' });
  }
};
