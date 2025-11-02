const { pool } = require('../config/db');
const { v4: uuidv4 } = require('uuid');

const Client = {
    // Helper to safely convert undefined → null
    safe: (v) => (v === undefined ? null : v),

    // 🏗 Create a new client
    create: async (clientData) => {
        const id = uuidv4();
        const { name, industry, website, company_size, account_manager_id } = clientData;

        if (!name || !account_manager_id) {
            console.warn('[Client.create] Missing required fields:', { name, account_manager_id });
        }

        const query = `
            INSERT INTO clients (id, name, industry, website, company_size, account_manager_id)
            VALUES (?, ?, ?, ?, ?, ?)
        `;

        const values = [
            id,
            Client.safe(name),
            Client.safe(industry),
            Client.safe(website),
            Client.safe(company_size),
            Client.safe(account_manager_id)
        ];

        try {
            await pool.execute(query, values);
            return { id, ...clientData };
        } catch (err) {
            console.error('❌ Error in Client.create:', err.message);
            throw err;
        }
    },

    // 🔍 Find client by ID
    findById: async (clientId) => {
        const query = `
            SELECT c.*, p.full_name AS account_manager_name
            FROM clients c
            LEFT JOIN profiles p ON c.account_manager_id = p.id
            WHERE c.id = ?
        `;
        try {
            const [rows] = await pool.execute(query, [Client.safe(clientId)]);
            return rows.length > 0 ? rows[0] : null;
        } catch (err) {
            console.error('❌ Error in Client.findById:', err.message);
            throw err;
        }
    },

    // 🧑‍💼 Find all clients managed by a recruiter
    findByRecruiter: async (recruiterId) => {
        const query = `
            SELECT c.*, p.full_name AS account_manager_name
            FROM clients c
            LEFT JOIN profiles p ON c.account_manager_id = p.id
            WHERE c.account_manager_id = ?
            ORDER BY c.created_at DESC
        `;
        try {
            const [rows] = await pool.execute(query, [Client.safe(recruiterId)]);
            return rows;
        } catch (err) {
            console.error('❌ Error in Client.findByRecruiter:', err.message);
            throw err;
        }
    },

    // ✏️ Update client
    update: async (clientId, updates) => {
        const fields = [];
        const values = [];

        const addField = (key, val) => {
            if (val !== undefined) {
                fields.push(`${key} = ?`);
                values.push(Client.safe(val));
            }
        };

        addField('name', updates.name);
        addField('industry', updates.industry);
        addField('website', updates.website);
        addField('company_size', updates.company_size);

        if (fields.length === 0) return null;

        const query = `UPDATE clients SET ${fields.join(', ')} WHERE id = ?`;
        values.push(Client.safe(clientId));

        try {
            await pool.execute(query, values);
            return await Client.findById(clientId);
        } catch (err) {
            console.error('❌ Error in Client.update:', err.message);
            throw err;
        }
    },

    // 🗑 Delete client
    delete: async (clientId) => {
        const query = `DELETE FROM clients WHERE id = ?`;
        try {
            const [result] = await pool.execute(query, [Client.safe(clientId)]);
            return result.affectedRows > 0;
        } catch (err) {
            console.error('❌ Error in Client.delete:', err.message);
            throw err;
        }
    },

    // 🔐 Check if client belongs to recruiter
    belongsToRecruiter: async (clientId, recruiterId) => {
        const query = `SELECT id FROM clients WHERE id = ? AND account_manager_id = ?`;
        try {
            const [rows] = await pool.execute(query, [
                Client.safe(clientId),
                Client.safe(recruiterId)
            ]);
            return rows.length > 0;
        } catch (err) {
            console.error('❌ Error in Client.belongsToRecruiter:', err.message);
            throw err;
        }
    },
};

module.exports = Client;
