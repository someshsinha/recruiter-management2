const { pool } = require('../config/db');
const { v4: uuidv4 } = require('uuid');

const ATSScoreHistory = {
    // Utility to safely convert undefined → null
    safe: (value) => (value === undefined ? null : value),

    // Create score history entry
    create: async (historyData) => {
        const id = uuidv4();
        const {
            application_id,
            score_value,
            scorer_type = 'Mock API'
        } = historyData;

        if (!application_id || score_value === undefined) {
            console.warn('[ATSScoreHistory.create] Missing fields:', { application_id, score_value });
        }

        const query = `
            INSERT INTO ats_score_history 
            (id, application_id, score_value, scorer_type)
            VALUES (?, ?, ?, ?)
        `;

        try {
            await pool.execute(query, [
                id,
                ATSScoreHistory.safe(application_id),
                ATSScoreHistory.safe(score_value),
                ATSScoreHistory.safe(scorer_type)
            ]);
        } catch (err) {
            console.error('❌ Error in ATSScoreHistory.create:', err.message);
            throw err;
        }

        return { id, ...historyData };
    },

    // Get history for an application
    findByApplication: async (applicationId) => {
        const query = `
            SELECT * 
            FROM ats_score_history 
            WHERE application_id = ?
            ORDER BY scored_at DESC
        `;

        try {
            const [rows] = await pool.execute(query, [ATSScoreHistory.safe(applicationId)]);
            return rows;
        } catch (err) {
            console.error('❌ Error in ATSScoreHistory.findByApplication:', err.message);
            throw err;
        }
    },
};

module.exports = ATSScoreHistory;

