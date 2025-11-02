const Application = require('../models/application.model');
const Job = require('../models/job.model');
const User = require('../models/user.model');
const ATSScoreHistory = require('../models/ats_score_history.model');
const { calculateATSScore } = require('./ats.service');
const { sendApplicationStatusEmail } = require('./email.service');

const applyToJob = async (applicantId, jobId, resumePath) => {
    // Verify applicant exists and is an applicant
    const user = await User.findById(applicantId);
    if (!user || user.role !== 'applicant') {
        const err = new Error('Only applicants can apply for jobs');
        err.status = 403;
        throw err;
    }

    // Verify job exists and is active
    const job = await Job.findById(jobId);
    if (!job) {
        const err = new Error('Job not found');
        err.status = 404;
        throw err;
    }

    if (job.status !== 'active') {
        const err = new Error('This job is no longer accepting applications');
        err.status = 400;
        throw err;
    }

    // Check for duplicate application
    const isDuplicate = await Application.checkDuplicate(jobId, applicantId);
    if (isDuplicate) {
        const err = new Error('You have already applied for this job');
        err.status = 400;
        throw err;
    }

    // Use resume from profile if not provided
    if (!resumePath) {
        if (!user.resume_path) {
            const err = new Error('Please upload a resume in your profile or provide one with the application');
            err.status = 400;
            throw err;
        }
        resumePath = user.resume_path;
    }

    // Calculate ATS score
    const atsScore = await calculateATSScore(resumePath, job.requirements);

    // Create application
    const application = await Application.create({
        job_id: jobId,
        applicant_id: applicantId,
        resume_path: resumePath,
        ats_score: atsScore
    });

    // Log score history
    await ATSScoreHistory.create({
        application_id: application.id,
        score_value: atsScore,
        scorer_type: 'Mock API'
    });

    // Send confirmation email (optional - can be async)
    try {
        await sendApplicationStatusEmail(user.email, user.full_name, job.title, 'applied');
    } catch (emailError) {
        console.error('Failed to send application email:', emailError);
        // Don't fail the application if email fails
    }

    return application;
};

const getApplicationsByApplicant = async (applicantId) => {
    return await Application.findByApplicant(applicantId);
};

const getApplicationsByRecruiter = async (recruiterId) => {
    return await Application.findByRecruiter(recruiterId);
};

const getApplicationsByJob = async (jobId, recruiterId) => {
    // Verify job belongs to recruiter
    const job = await Job.findById(jobId);
    if (!job || job.recruiter_id !== recruiterId) {
        const err = new Error('Access denied');
        err.status = 403;
        throw err;
    }

    return await Application.findByJob(jobId);
};

const updateApplicationStatus = async (applicationId, recruiterId, newStatus) => {
    console.log("🧩 Recruiter trying to update:", recruiterId);
    console.log("🧩 Application ID:", applicationId);
    console.log("🧩 New status:", newStatus);

    // Verify application belongs to recruiter's job
    const belongs = await Application.belongsToRecruiter(applicationId, recruiterId);
    if (!belongs) {
        const err = new Error('Access denied');
        err.status = 403;
        throw err;
    }

    // Get application details for email
    const application = await Application.findById(applicationId);
    if (!application) {
        const err = new Error('Application not found');
        err.status = 404;
        throw err;
    }

    // Update status
    const updated = await Application.updateStatus(applicationId, newStatus);

    // Send status change email
    try {
        const applicant = await User.findById(application.applicant_id);
        await sendApplicationStatusEmail(
            applicant.email,
            applicant.full_name,
            application.job_title,
            newStatus
        );
    } catch (emailError) {
        console.error('Failed to send status email:', emailError);
    }

    return updated;
};

module.exports = {
    applyToJob,
    getApplicationsByApplicant,
    getApplicationsByRecruiter,
    getApplicationsByJob,
    updateApplicationStatus,
};

