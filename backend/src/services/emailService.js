const nodemailer = require('nodemailer');
const logger = require('../config/logger');

let transporter = null;

const getTransporter = () => {
  if (!transporter) {
    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.SMTP_PORT) || 587,
        secure: false,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
    }
  }
  return transporter;
};

const sendEmail = async (to, subject, html) => {
  const transport = getTransporter();
  if (!transport) {
    logger.warn('Email not configured. Skipping email to:', to);
    return false;
  }
  try {
    await transport.sendMail({
      from: process.env.EMAIL_FROM || 'noreply@recruitment.com',
      to,
      subject,
      html,
    });
    logger.info(`Email sent to ${to}: ${subject}`);
    return true;
  } catch (error) {
    logger.error('Failed to send email:', error);
    return false;
  }
};

const sendVerificationEmail = async (user, token) => {
  const verifyUrl = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #2563eb;">Welcome to RecruitPro!</h2>
      <p>Hi ${user.first_name},</p>
      <p>Please verify your email address by clicking the button below:</p>
      <a href="${verifyUrl}" style="display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px; margin: 16px 0;">
        Verify Email
      </a>
      <p>Or copy this link: <a href="${verifyUrl}">${verifyUrl}</a></p>
      <p style="color: #6b7280; font-size: 14px;">This link expires in 24 hours.</p>
    </div>
  `;
  return sendEmail(user.email, 'Verify Your Email - RecruitPro', html);
};

const sendApplicationStatusEmail = async (user, jobTitle, status) => {
  const statusMessages = {
    screening: 'Your application is now under review.',
    testing: 'You have been selected for the testing phase! Please check your dashboard for available tests.',
    interview: 'Congratulations! You have been selected for an interview.',
    offered: 'We are pleased to inform you that you have been offered a position!',
    rejected: 'We regret to inform you that your application was not selected at this time.',
    hired: 'Welcome aboard! Your hiring process is complete.',
  };
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #2563eb;">Application Update - RecruitPro</h2>
      <p>Hi ${user.first_name},</p>
      <p>Your application for <strong>${jobTitle}</strong> has been updated.</p>
      <p><strong>New Status:</strong> ${status.charAt(0).toUpperCase() + status.slice(1)}</p>
      <p>${statusMessages[status] || ''}</p>
      <a href="${process.env.FRONTEND_URL}/dashboard" style="display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px; margin: 16px 0;">
        View Dashboard
      </a>
    </div>
  `;
  return sendEmail(user.email, `Application Update: ${jobTitle} - RecruitPro`, html);
};

const sendTestNotificationEmail = async (user, testTitle, jobTitle) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #2563eb;">New Test Assigned - RecruitPro</h2>
      <p>Hi ${user.first_name},</p>
      <p>A new test has been assigned to you for the position: <strong>${jobTitle}</strong></p>
      <p><strong>Test:</strong> ${testTitle}</p>
      <a href="${process.env.FRONTEND_URL}/dashboard" style="display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px; margin: 16px 0;">
        Take Test
      </a>
    </div>
  `;
  return sendEmail(user.email, `New Test Assigned: ${testTitle} - RecruitPro`, html);
};

const sendInterviewScheduleEmail = async (user, interview, jobTitle) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #2563eb;">Interview Scheduled - RecruitPro</h2>
      <p>Hi ${user.first_name},</p>
      <p>An interview has been scheduled for the position: <strong>${jobTitle}</strong></p>
      <p><strong>Date:</strong> ${new Date(interview.scheduled_at).toLocaleString()}</p>
      <p><strong>Duration:</strong> ${interview.duration_minutes} minutes</p>
      ${interview.location ? `<p><strong>Location:</strong> ${interview.location}</p>` : ''}
      ${interview.meeting_link ? `<p><strong>Meeting Link:</strong> <a href="${interview.meeting_link}">${interview.meeting_link}</a></p>` : ''}
      ${interview.notes ? `<p><strong>Notes:</strong> ${interview.notes}</p>` : ''}
    </div>
  `;
  return sendEmail(user.email, `Interview Scheduled: ${jobTitle} - RecruitPro`, html);
};

module.exports = {
  sendEmail,
  sendVerificationEmail,
  sendApplicationStatusEmail,
  sendTestNotificationEmail,
  sendInterviewScheduleEmail,
};
