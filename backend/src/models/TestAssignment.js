const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const TestAssignment = sequelize.define('TestAssignment', {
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
  test_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'tests', key: 'id' },
  },
  status: {
    type: DataTypes.ENUM('pending', 'in_progress', 'completed', 'expired', 'graded'),
    defaultValue: 'pending',
  },
  started_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  completed_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  score: {
    type: DataTypes.FLOAT,
    allowNull: true,
  },
  max_score: {
    type: DataTypes.FLOAT,
    allowNull: true,
  },
  tab_switches: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  is_flagged: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
}, {
  tableName: 'test_assignments',
});

module.exports = TestAssignment;
