const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Test = sequelize.define('Test', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  job_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'jobs', key: 'id' },
  },
  title: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  type: {
    type: DataTypes.ENUM('mcq', 'essay', 'coding', 'psychotest'),
    allowNull: false,
  },
  duration_minutes: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 60,
  },
  total_points: {
    type: DataTypes.INTEGER,
    defaultValue: 100,
  },
  passing_score: {
    type: DataTypes.INTEGER,
    defaultValue: 60,
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  randomize_questions: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  created_by: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'users', key: 'id' },
  },
}, {
  tableName: 'tests',
});

module.exports = Test;
