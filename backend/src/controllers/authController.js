const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { User, CandidateProfile } = require('../models');
const { sendVerificationEmail } = require('../services/emailService');
const { createNotification } = require('../services/notificationService');
const { createAuditLog } = require('../middleware/auditLog');
const logger = require('../config/logger');

const generateTokens = (user) => {
  const accessToken = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '15m' }
  );
  const refreshToken = jwt.sign(
    { id: user.id },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRE || '7d' }
  );
  return { accessToken, refreshToken };
};

exports.register = async (req, res) => {
  try {
    const { email, password, first_name, last_name, role } = req.body;

    const existing = await User.findOne({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: 'Email already registered.' });
    }

    const allowedRole = ['candidate', 'hr'].includes(role) ? role : 'candidate';
    const verificationToken = uuidv4();

    const user = await User.create({
      email,
      password,
      first_name,
      last_name,
      role: allowedRole,
      verification_token: verificationToken,
    });

    if (allowedRole === 'candidate') {
      await CandidateProfile.create({ user_id: user.id });
    }

    await sendVerificationEmail(user, verificationToken);
    await createAuditLog(user.id, 'REGISTER', 'user', user.id, { role: allowedRole }, req);
    await createNotification(user.id, 'Welcome!', 'Your account has been created. Please verify your email.', 'info');

    const { accessToken, refreshToken } = generateTokens(user);
    user.refresh_token = refreshToken;
    await user.save();

    res.status(201).json({
      message: 'Registration successful. Please verify your email.',
      user: user.toJSON(),
      accessToken,
      refreshToken,
    });
  } catch (error) {
    logger.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed.' });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (!user.is_active) {
      return res.status(403).json({ error: 'Account is deactivated.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const { accessToken, refreshToken } = generateTokens(user);
    user.refresh_token = refreshToken;
    await user.save();

    await createAuditLog(user.id, 'LOGIN', 'user', user.id, null, req);

    res.json({
      user: user.toJSON(),
      accessToken,
      refreshToken,
    });
  } catch (error) {
    logger.error('Login error:', error);
    res.status(500).json({ error: 'Login failed.' });
  }
};

exports.logout = async (req, res) => {
  try {
    req.user.refresh_token = null;
    await req.user.save();
    await createAuditLog(req.user.id, 'LOGOUT', 'user', req.user.id, null, req);
    res.json({ message: 'Logged out successfully.' });
  } catch (error) {
    logger.error('Logout error:', error);
    res.status(500).json({ error: 'Logout failed.' });
  }
};

exports.refreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token required.' });
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findByPk(decoded.id);

    if (!user || user.refresh_token !== refreshToken) {
      return res.status(401).json({ error: 'Invalid refresh token.' });
    }

    const tokens = generateTokens(user);
    user.refresh_token = tokens.refreshToken;
    await user.save();

    res.json({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Refresh token expired. Please login again.' });
    }
    logger.error('Refresh token error:', error);
    res.status(500).json({ error: 'Token refresh failed.' });
  }
};

exports.verifyEmail = async (req, res) => {
  try {
    const { token } = req.params;
    const user = await User.findOne({ where: { verification_token: token } });

    if (!user) {
      return res.status(400).json({ error: 'Invalid verification token.' });
    }

    user.email_verified = true;
    user.verification_token = null;
    await user.save();

    await createAuditLog(user.id, 'EMAIL_VERIFIED', 'user', user.id, null, req);

    res.json({ message: 'Email verified successfully.' });
  } catch (error) {
    logger.error('Email verification error:', error);
    res.status(500).json({ error: 'Verification failed.' });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      include: [{ association: 'profile' }],
    });
    res.json({ user: user.toJSON() });
  } catch (error) {
    logger.error('Get me error:', error);
    res.status(500).json({ error: 'Failed to get user info.' });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { current_password, new_password } = req.body;
    const user = await User.findByPk(req.user.id);

    const isMatch = await user.comparePassword(current_password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }

    user.password = new_password;
    await user.save();

    await createAuditLog(user.id, 'PASSWORD_CHANGED', 'user', user.id, null, req);
    res.json({ message: 'Password changed successfully.' });
  } catch (error) {
    logger.error('Change password error:', error);
    res.status(500).json({ error: 'Failed to change password.' });
  }
};
