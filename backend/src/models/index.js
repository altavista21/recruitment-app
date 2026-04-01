const sequelize = require('../config/database');
const User = require('./User');
const CandidateProfile = require('./CandidateProfile');
const Job = require('./Job');
const Application = require('./Application');
const Test = require('./Test');
const TestQuestion = require('./TestQuestion');
const TestAssignment = require('./TestAssignment');
const TestAnswer = require('./TestAnswer');
const InterviewSchedule = require('./InterviewSchedule');
const AuditLog = require('./AuditLog');
const Notification = require('./Notification');

// User <-> CandidateProfile
User.hasOne(CandidateProfile, { foreignKey: 'user_id', as: 'profile' });
CandidateProfile.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// User <-> Job (created by)
User.hasMany(Job, { foreignKey: 'created_by', as: 'created_jobs' });
Job.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });

// User <-> Application (candidate)
User.hasMany(Application, { foreignKey: 'candidate_id', as: 'applications' });
Application.belongsTo(User, { foreignKey: 'candidate_id', as: 'candidate' });

// Job <-> Application
Job.hasMany(Application, { foreignKey: 'job_id', as: 'applications' });
Application.belongsTo(Job, { foreignKey: 'job_id', as: 'job' });

// Job <-> Test
Job.hasMany(Test, { foreignKey: 'job_id', as: 'tests' });
Test.belongsTo(Job, { foreignKey: 'job_id', as: 'job' });

// Test <-> TestQuestion
Test.hasMany(TestQuestion, { foreignKey: 'test_id', as: 'questions' });
TestQuestion.belongsTo(Test, { foreignKey: 'test_id', as: 'test' });

// Application <-> TestAssignment
Application.hasMany(TestAssignment, { foreignKey: 'application_id', as: 'test_assignments' });
TestAssignment.belongsTo(Application, { foreignKey: 'application_id', as: 'application' });

// Test <-> TestAssignment
Test.hasMany(TestAssignment, { foreignKey: 'test_id', as: 'assignments' });
TestAssignment.belongsTo(Test, { foreignKey: 'test_id', as: 'test' });

// TestAssignment <-> TestAnswer
TestAssignment.hasMany(TestAnswer, { foreignKey: 'assignment_id', as: 'answers' });
TestAnswer.belongsTo(TestAssignment, { foreignKey: 'assignment_id', as: 'assignment' });

// TestQuestion <-> TestAnswer
TestQuestion.hasMany(TestAnswer, { foreignKey: 'question_id', as: 'answers' });
TestAnswer.belongsTo(TestQuestion, { foreignKey: 'question_id', as: 'question' });

// Application <-> InterviewSchedule
Application.hasMany(InterviewSchedule, { foreignKey: 'application_id', as: 'interviews' });
InterviewSchedule.belongsTo(Application, { foreignKey: 'application_id', as: 'application' });

// User <-> InterviewSchedule (interviewer)
User.hasMany(InterviewSchedule, { foreignKey: 'interviewer_id', as: 'interviews_conducted' });
InterviewSchedule.belongsTo(User, { foreignKey: 'interviewer_id', as: 'interviewer' });

// User <-> AuditLog
User.hasMany(AuditLog, { foreignKey: 'user_id', as: 'audit_logs' });
AuditLog.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// User <-> Notification
User.hasMany(Notification, { foreignKey: 'user_id', as: 'notifications' });
Notification.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// User <-> TestAnswer (graded by)
User.hasMany(TestAnswer, { foreignKey: 'graded_by', as: 'graded_answers' });
TestAnswer.belongsTo(User, { foreignKey: 'graded_by', as: 'grader' });

// User <-> Test (created by)
User.hasMany(Test, { foreignKey: 'created_by', as: 'created_tests' });
Test.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });

module.exports = {
  sequelize,
  User,
  CandidateProfile,
  Job,
  Application,
  Test,
  TestQuestion,
  TestAssignment,
  TestAnswer,
  InterviewSchedule,
  AuditLog,
  Notification,
};
