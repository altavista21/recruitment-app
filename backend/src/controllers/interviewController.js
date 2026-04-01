const { InterviewSchedule, Application, Job, User } = require('../models');
const { createAuditLog } = require('../middleware/auditLog');
const { createNotification } = require('../services/notificationService');
const { sendInterviewScheduleEmail } = require('../services/emailService');
const logger = require('../config/logger');

exports.scheduleInterview = async (req, res) => {
  try {
    const { application_id, scheduled_at, duration_minutes, location, meeting_link, notes } = req.body;

    const application = await Application.findByPk(application_id, {
      include: [
        { model: Job, as: 'job' },
        { model: User, as: 'candidate' },
      ],
    });
    if (!application) return res.status(404).json({ error: 'Application not found.' });

    const interview = await InterviewSchedule.create({
      application_id,
      scheduled_at,
      duration_minutes: duration_minutes || 60,
      location,
      meeting_link,
      interviewer_id: req.user.id,
      notes,
    });

    await createNotification(
      application.candidate_id,
      'Interview Scheduled',
      `Interview for "${application.job.title}" on ${new Date(scheduled_at).toLocaleDateString()}`,
      'info',
      '/dashboard'
    );
    await sendInterviewScheduleEmail(application.candidate, interview, application.job.title);
    await createAuditLog(req.user.id, 'INTERVIEW_SCHEDULED', 'interview', interview.id, { application_id, scheduled_at }, req);

    res.status(201).json({ interview });
  } catch (error) {
    logger.error('Schedule interview error:', error);
    res.status(500).json({ error: 'Failed to schedule interview.' });
  }
};

exports.getInterviews = async (req, res) => {
  try {
    const where = {};
    if (req.user.role === 'candidate') {
      const applications = await Application.findAll({
        where: { candidate_id: req.user.id },
        attributes: ['id'],
      });
      where.application_id = applications.map((a) => a.id);
    }

    const interviews = await InterviewSchedule.findAll({
      where,
      include: [
        {
          model: Application,
          as: 'application',
          include: [
            { model: Job, as: 'job', attributes: ['id', 'title'] },
            { model: User, as: 'candidate', attributes: ['id', 'first_name', 'last_name', 'email'] },
          ],
        },
        { model: User, as: 'interviewer', attributes: ['id', 'first_name', 'last_name'] },
      ],
      order: [['scheduled_at', 'ASC']],
    });

    res.json({ interviews });
  } catch (error) {
    logger.error('Get interviews error:', error);
    res.status(500).json({ error: 'Failed to fetch interviews.' });
  }
};

exports.updateInterview = async (req, res) => {
  try {
    const interview = await InterviewSchedule.findByPk(req.params.id);
    if (!interview) return res.status(404).json({ error: 'Interview not found.' });

    await interview.update(req.body);
    await createAuditLog(req.user.id, 'INTERVIEW_UPDATED', 'interview', interview.id, req.body, req);

    res.json({ interview });
  } catch (error) {
    logger.error('Update interview error:', error);
    res.status(500).json({ error: 'Failed to update interview.' });
  }
};
