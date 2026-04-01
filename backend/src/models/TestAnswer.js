const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const TestAnswer = sequelize.define('TestAnswer', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  assignment_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'test_assignments', key: 'id' },
  },
  question_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'test_questions', key: 'id' },
  },
  answer_text: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  selected_option: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  code_submission: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  is_correct: {
    type: DataTypes.BOOLEAN,
    allowNull: true,
  },
  score: {
    type: DataTypes.FLOAT,
    allowNull: true,
  },
  graded_by: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'users', key: 'id' },
  },
  feedback: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
}, {
  tableName: 'test_answers',
});

module.exports = TestAnswer;
