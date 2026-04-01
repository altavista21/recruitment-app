const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const TestQuestion = sequelize.define('TestQuestion', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  test_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'tests', key: 'id' },
  },
  question_text: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  question_type: {
    type: DataTypes.ENUM('mcq', 'essay', 'coding', 'psychotest'),
    allowNull: false,
  },
  options: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'For MCQ: [{label: "A", text: "...", is_correct: true}]',
  },
  correct_answer: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  points: {
    type: DataTypes.INTEGER,
    defaultValue: 10,
  },
  order_index: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  code_template: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Starter code for coding questions',
  },
  code_language: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  test_cases: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'For coding: [{input: "...", expected_output: "..."}]',
  },
}, {
  tableName: 'test_questions',
});

module.exports = TestQuestion;
