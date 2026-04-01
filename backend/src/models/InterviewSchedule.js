const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const InterviewSchedule = sequelize.define('InterviewSchedule', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  application_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'applications', key: 'id' },
  },
  scheduled_at: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  duration_minutes: {
    type: DataTypes.INTEGER,
    defaultValue: 60,
  },
  location: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  meeting_link: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  interviewer_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'users', key: 'id' },
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  status: {
    type: DataTypes.ENUM('scheduled', 'completed', 'cancelled', 'rescheduled'),
    defaultValue: 'scheduled',
  },
  feedback: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  rating: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: { min: 1, max: 5 },
  },
}, {
  tableName: 'interview_schedules',
});

module.exports = InterviewSchedule;
