const { pool } = require('../config/db');
const { v4: uuidv4 } = require('uuid');

const Application = {
    // Utility to safely convert undefined → null
    safe: (value) => (value === undefined ? null : value),

    // Create a new application
    create: async (applicationData) => {
        const id = uuidv4();
        const {
            job_id,
            applicant_id,
            resume_path,
            ats_score = 0
        } = applicationData;

        // Debugging log (remove later if you want)
        if (!job_id || !applicant_id) {
            console.warn('[Application.create] Missing required fields:', { job_id, applicant_id });
        }

        const query = `
            INSERT INTO applications 
            (id, job_id, applicant_id, resume_path, ats_score, status)
            VALUES (?, ?, ?, ?, ?, 'applied')
        `;

        try {
            await pool.execute(query, [
                id,
                Application.safe(job_id),
                Application.safe(applicant_id),
                Application.safe(resume_path),
                Application.safe(ats_score)
            ]);
        } catch (err) {
            console.error('❌ Error in Application.create:', err.message);
            throw err;
        }

        return Application.findById(id);
    },

    // Find application by ID
    findById: async (applicationId) => {
        const query = `
            SELECT 
                a.*,
                j.title AS job_title,
                j.domain AS job_domain,
                j.location AS job_location,
                c.name AS company_name,
                p.full_name AS applicant_name,
                p.domain AS applicant_domain
            FROM applications a
            JOIN job_adverts j ON a.job_id = j.id
            JOIN clients c ON j.client_id = c.id
            JOIN profiles p ON a.applicant_id = p.id
            WHERE a.id = ?
        `;
        const [rows] = await pool.execute(query, [Application.safe(applicationId)]);
        return rows.length > 0 ? rows[0] : null;
    },

    // Find all applications by applicant
    findByApplicant: async (applicantId) => {
        const query = `
            SELECT 
                a.*,
                j.title AS job_title,
                j.domain AS job_domain,
                j.location AS job_location,
                c.name AS company_name
            FROM applications a
            JOIN job_adverts j ON a.job_id = j.id
            JOIN clients c ON j.client_id = c.id
            WHERE a.applicant_id = ?
            ORDER BY a.created_at DESC
        `;
        const [rows] = await pool.execute(query, [Application.safe(applicantId)]);
        return rows;
    },

    // Find all applications for jobs posted by a recruiter
    findByRecruiter: async (recruiterId) => {
        const query = `
            SELECT 
                a.*,
                j.title AS job_title,
                j.domain AS job_domain,
                c.name AS company_name,
                p.full_name AS applicant_name,
                p.domain AS applicant_domain,
                p.resume_path AS applicant_resume
            FROM applications a
            JOIN job_adverts j ON a.job_id = j.id
            JOIN clients c ON j.client_id = c.id
            JOIN profiles p ON a.applicant_id = p.id
            WHERE j.recruiter_id = ?
            ORDER BY a.ats_score DESC, a.created_at DESC
        `;
        const [rows] = await pool.execute(query, [Application.safe(recruiterId)]);
        return rows;
    },

  // ✅ Find applications for a specific job (used by recruiter dashboard)
findByJob: async (jobId) => {
    const query = `
        SELECT 
            a.id AS application_id,
            a.job_id,
            a.applicant_id,
            a.ats_score,
            a.status,
            a.created_at,
            p.full_name AS applicant_name,
            p.domain AS applicant_domain,
            p.resume_path AS applicant_resume,
            p.linkedin_url AS applicant_linkedin,
            p.github_url AS applicant_github,
            p.twitter_url AS applicant_twitter,
            p.portfolio_url AS applicant_portfolio,
            u.email AS applicant_email
        FROM applications a
        JOIN profiles p ON a.applicant_id = p.id
        JOIN users u ON a.applicant_id = u.id
        WHERE a.job_id = ?
        ORDER BY a.ats_score DESC, a.created_at DESC
    `;
    try {
        const [rows] = await pool.execute(query, [jobId]);
        return rows;
    } catch (err) {
        console.error('❌ Error in Application.findByJob:', err.message);
        throw err;
    }
},


    // Update application status
    updateStatus: async (applicationId, status) => {
        const query = `UPDATE applications SET status = ? WHERE id = ?`;
        await pool.execute(query, [
            Application.safe(status),
            Application.safe(applicationId)
        ]);
        return Application.findById(applicationId);
    },

    // Check if user already applied for this job
    checkDuplicate: async (jobId, applicantId) => {
        const query = `
            SELECT id 
            FROM applications 
            WHERE job_id = ? AND applicant_id = ?
        `;
        const [rows] = await pool.execute(query, [
            Application.safe(jobId),
            Application.safe(applicantId)
        ]);
        return rows.length > 0;
    },

    // Check if application belongs to recruiter (via job)
    belongsToRecruiter: async (applicationId, recruiterId) => {
        const query = `
            SELECT a.id 
            FROM applications a
            JOIN job_adverts j ON a.job_id = j.id
            WHERE a.id = ? AND j.recruiter_id = ?
        `;
        const [rows] = await pool.execute(query, [
            Application.safe(applicationId),
            Application.safe(recruiterId)
        ]);
        return rows.length > 0;
    },
};

module.exports = Application;

