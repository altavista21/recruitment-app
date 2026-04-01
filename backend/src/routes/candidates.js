const express = require('express');
const router = express.Router();
const candidateController = require('../controllers/candidateController');
const { authenticate, authorize } = require('../middleware/auth');
const { uploadResume } = require('../middleware/upload');

router.get('/profile', authenticate, authorize('candidate'), candidateController.getProfile);
router.put('/profile', authenticate, authorize('candidate'), candidateController.updateProfile);
router.post('/upload-resume', authenticate, authorize('candidate'), uploadResume.single('resume'), candidateController.uploadResume);

module.exports = router;
