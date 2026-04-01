const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Application = sequelize.define('Application', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  candidate_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'users', key: 'id' },
  },
  job_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'jobs', key: 'id' },
  },
  status: {
    type: DataTypes.ENUM('applied', 'screening', 'testing', 'interview', 'offered', 'hired', 'rejected'),
    defaultValue: 'applied',
  },
  cover_letter: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
}, {
  tableName: 'applications',
  indexes: [
    { unique: true, fields: ['candidate_id', 'job_id'] },
  ],
});

module.exports = Application;
