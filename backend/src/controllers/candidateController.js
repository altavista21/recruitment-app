const { CandidateProfile, User } = require('../models');
const { createAuditLog } = require('../middleware/auditLog');
const logger = require('../config/logger');
const path = require('path');

exports.getProfile = async (req, res) => {
  try {
    let profile = await CandidateProfile.findOne({
      where: { user_id: req.user.id },
      include: [{ model: User, as: 'user', attributes: ['id', 'first_name', 'last_name', 'email', 'role'] }],
    });

    if (!profile) {
      profile = await CandidateProfile.create({ user_id: req.user.id });
      profile = await CandidateProfile.findOne({
        where: { user_id: req.user.id },
        include: [{ model: User, as: 'user', attributes: ['id', 'first_name', 'last_name', 'email', 'role'] }],
      });
    }

    res.json({ profile });
  } catch (error) {
    logger.error('Get profile error:', error);
    res.status(500).json({ error: 'Failed to fetch profile.' });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { phone, date_of_birth, address, skills, experience_years, education, linkedin_url, summary } = req.body;

    let profile = await CandidateProfile.findOne({ where: { user_id: req.user.id } });
    if (!profile) {
      profile = await CandidateProfile.create({ user_id: req.user.id });
    }

    await profile.update({
      phone,
      date_of_birth,
      address,
      skills: skills || profile.skills,
      experience_years: experience_years !== undefined ? experience_years : profile.experience_years,
      education,
      linkedin_url,
      summary,
    });

    if (req.body.first_name || req.body.last_name) {
      const user = await User.findByPk(req.user.id);
      if (req.body.first_name) user.first_name = req.body.first_name;
      if (req.body.last_name) user.last_name = req.body.last_name;
      await user.save();
    }

    await createAuditLog(req.user.id, 'PROFILE_UPDATED', 'candidate_profile', profile.id, null, req);

    const updatedProfile = await CandidateProfile.findOne({
      where: { user_id: req.user.id },
      include: [{ model: User, as: 'user', attributes: ['id', 'first_name', 'last_name', 'email', 'role'] }],
    });

    res.json({ profile: updatedProfile });
  } catch (error) {
    logger.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
};

exports.uploadResume = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }

    let profile = await CandidateProfile.findOne({ where: { user_id: req.user.id } });
    if (!profile) {
      profile = await CandidateProfile.create({ user_id: req.user.id });
    }

    profile.resume_url = `/uploads/${req.file.filename}`;
    await profile.save();

    await createAuditLog(req.user.id, 'RESUME_UPLOADED', 'candidate_profile', profile.id, { filename: req.file.filename }, req);

    res.json({ message: 'Resume uploaded successfully.', resume_url: profile.resume_url });
  } catch (error) {
    logger.error('Upload resume error:', error);
    res.status(500).json({ error: 'Failed to upload resume.' });
  }
};
