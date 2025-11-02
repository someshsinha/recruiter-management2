const { pool } = require('../config/db');
const { v4: uuidv4 } = require('uuid');

const safe = (val) => (val !== undefined ? val : null);

const Job = {
    // ✅ Create a new job
    create: async (jobData) => {
        const id = uuidv4();
        const {
            recruiter_id,
            client_id,
            title,
            domain,
            location,
            job_type,
            description,
            requirements,
            salary_range,
            status = 'active'
        } = jobData;

        const query = `
            INSERT INTO job_adverts 
            (id, recruiter_id, client_id, title, domain, location, job_type, description, requirements, salary_range, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        try {
            await pool.execute(query, [
                id,
                safe(recruiter_id),
                safe(client_id),
                safe(title),
                safe(domain),
                safe(location),
                safe(job_type),
                safe(description),
                safe(requirements),
                safe(salary_range),
                safe(status)
            ]);

            return await Job.findById(id);
        } catch (err) {
            console.error('❌ Error in Job.create:', err.message);
            throw err;
        }
    },

    // ✅ Find job by ID with client & recruiter details
    findById: async (jobId) => {
        const query = `
            SELECT 
                j.*,
                c.name AS client_name,
                c.industry AS client_industry,
                p.full_name AS recruiter_name,
                COUNT(a.id) AS application_count
            FROM job_adverts j
            LEFT JOIN clients c ON j.client_id = c.id
            LEFT JOIN profiles p ON j.recruiter_id = p.id
            LEFT JOIN applications a ON a.job_id = j.id
            WHERE j.id = ?
            GROUP BY j.id
        `;
        try {
            const [rows] = await pool.execute(query, [jobId]);
            return rows.length > 0 ? rows[0] : null;
        } catch (err) {
            console.error('❌ Error in Job.findById:', err.message);
            throw err;
        }
    },

    // ✅ Find all jobs created by a recruiter (⚙️ Fixed to include applicant count)
    findByRecruiter: async (recruiterId) => {
        const query = `
            SELECT 
                j.*, 
                c.name AS client_name,
                c.industry AS client_industry,
                COUNT(a.id) AS application_count
            FROM job_adverts j
            LEFT JOIN clients c ON j.client_id = c.id
            LEFT JOIN applications a ON a.job_id = j.id
            WHERE j.recruiter_id = ?
            GROUP BY j.id
            ORDER BY j.created_at DESC
        `;
        try {
            const [rows] = await pool.execute(query, [recruiterId]);
            return rows;
        } catch (err) {
            console.error('❌ Error in Job.findByRecruiter:', err.message);
            throw err;
        }
    },

    // ✅ Search jobs by domain (for applicants)
    searchByDomain: async (domain) => {
        const query = `
            SELECT 
                j.*, 
                c.name AS client_name,
                c.industry AS client_industry,
                p.full_name AS recruiter_name,
                COUNT(a.id) AS application_count
            FROM job_adverts j
            LEFT JOIN clients c ON j.client_id = c.id
            LEFT JOIN profiles p ON j.recruiter_id = p.id
            LEFT JOIN applications a ON a.job_id = j.id
            WHERE j.domain = ? AND j.status = 'active'
            GROUP BY j.id
            ORDER BY j.created_at DESC
        `;
        try {
            const [rows] = await pool.execute(query, [domain]);
            return rows;
        } catch (err) {
            console.error('❌ Error in Job.searchByDomain:', err.message);
            throw err;
        }
    },

    // ✅ Get all active jobs (with application count)
    findAllActive: async () => {
        const query = `
            SELECT 
                j.*, 
                c.name AS client_name,
                c.industry AS client_industry,
                p.full_name AS recruiter_name,
                COUNT(a.id) AS application_count
            FROM job_adverts j
            LEFT JOIN clients c ON j.client_id = c.id
            LEFT JOIN profiles p ON j.recruiter_id = p.id
            LEFT JOIN applications a ON a.job_id = j.id
            WHERE j.status = 'active'
            GROUP BY j.id
            ORDER BY j.created_at DESC
        `;
        try {
            const [rows] = await pool.execute(query);
            return rows;
        } catch (err) {
            console.error('❌ Error in Job.findAllActive:', err.message);
            throw err;
        }
    },

    // ✅ Update job details
    update: async (jobId, updates) => {
        try {
            const fields = [];
            const values = [];
            const allowedFields = [
                'title',
                'domain',
                'location',
                'job_type',
                'description',
                'requirements',
                'salary_range',
                'status'
            ];

            for (const field of allowedFields) {
                if (updates[field] !== undefined) {
                    fields.push(`${field} = ?`);
                    values.push(safe(updates[field]));
                }
            }

            if (fields.length === 0) return null;

            values.push(jobId);
            const query = `UPDATE job_adverts SET ${fields.join(', ')} WHERE id = ?`;
            await pool.execute(query, values);

            return await Job.findById(jobId);
        } catch (err) {
            console.error('❌ Error in Job.update:', err.message);
            throw err;
        }
    },

    // ✅ Update job status only
    updateStatus: async (jobId, status) => {
        const query = `UPDATE job_adverts SET status = ? WHERE id = ?`;
        try {
            await pool.execute(query, [status, jobId]);
            return await Job.findById(jobId);
        } catch (err) {
            console.error('❌ Error in Job.updateStatus:', err.message);
            throw err;
        }
    },

    // ✅ Delete job
    delete: async (jobId) => {
        const query = `DELETE FROM job_adverts WHERE id = ?`;
        try {
            const [result] = await pool.execute(query, [jobId]);
            return result.affectedRows > 0;
        } catch (err) {
            console.error('❌ Error in Job.delete:', err.message);
            throw err;
        }
    },

    // ✅ Check if a job belongs to recruiter
    belongsToRecruiter: async (jobId, recruiterId) => {
        const query = `SELECT id FROM job_adverts WHERE id = ? AND recruiter_id = ?`;
        try {
            const [rows] = await pool.execute(query, [jobId, recruiterId]);
            return rows.length > 0;
        } catch (err) {
            console.error('❌ Error in Job.belongsToRecruiter:', err.message);
            throw err;
        }
    }
};

module.exports = Job;

