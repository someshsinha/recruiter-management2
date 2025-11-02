const applicationService = require('../services/application.service');

exports.applyToJob = async (req, res) => {
    try {
        const { job_id } = req.body;
        const resumePath = req.file ? req.file.path : null;

        const application = await applicationService.applyToJob(
            req.userId,
            job_id,
            resumePath
        );

        res.status(201).json({
            message: 'Application submitted successfully',
            application
        });
    } catch (error) {
        const status = error.status || 500;
        res.status(status).json({ message: error.message });
    }
};

exports.getMyApplications = async (req, res) => {
    try {
        const applications = await applicationService.getApplicationsByApplicant(req.userId);
        res.status(200).json({ applications });
    } catch (error) {
        const status = error.status || 500;
        res.status(status).json({ message: error.message });
    }
};

exports.getApplicationsForRecruiter = async (req, res) => {
    try {
        const applications = await applicationService.getApplicationsByRecruiter(req.userId);
        res.status(200).json({ applications });
    } catch (error) {
        const status = error.status || 500;
        res.status(status).json({ message: error.message });
    }
};

exports.getApplicationsForJob = async (req, res) => {
    try {
        const { jobId } = req.params;
        const applications = await applicationService.getApplicationsByJob(jobId, req.userId);
        res.status(200).json({ applications });
    } catch (error) {
        const status = error.status || 500;
        res.status(status).json({ message: error.message });
    }
};

exports.updateApplicationStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const { applicationId } = req.params; // ✅ correct param name
        const updated = await applicationService.updateApplicationStatus(
            applicationId,
            req.userId,
            status
        );
        res.status(200).json({ message: 'Application status updated', updated });
    } catch (error) {
        const statusCode = error.status || 500;
        res.status(statusCode).json({ message: error.message });
    }
};


