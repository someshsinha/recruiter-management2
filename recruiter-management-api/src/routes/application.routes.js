const express = require('express');
const {
    applyToJob,
    getMyApplications,
    getApplicationsForRecruiter,
    getApplicationsForJob,
    updateApplicationStatus,
} = require('../controllers/application.controller');
const { validateApplication, validateStatusUpdate } = require('../validators/application.validator');
const authMiddleware = require('../middleware/auth.middleware');
const upload = require('../config/multer');

const router = express.Router();

// All application routes require authentication
router.use(authMiddleware);

// Apply for a job (applicants only)
router.post('/', upload.single('resume'), validateApplication, applyToJob);

// Get my applications (applicants)
router.get('/my-applications', getMyApplications);

// Get all applications for recruiter's jobs (recruiters only)
router.get('/recruiter', getApplicationsForRecruiter);

// Get applications for a specific job (recruiters only)
router.get('/job/:jobId', getApplicationsForJob);

// Update application status (recruiters only)
router.patch('/:applicationId/status', validateStatusUpdate, updateApplicationStatus);

module.exports = router;

