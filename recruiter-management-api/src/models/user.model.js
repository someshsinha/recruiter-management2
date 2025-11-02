const { pool } = require('../config/db');
const { v4: uuidv4 } = require('uuid');

// Helper: safely replace undefined with null
const safe = (val) => (val !== undefined ? val : null);

const User = {
    // 🔹 Create a new user (without verification)
    create: async (email, passwordHash, role) => {
        const id = uuidv4();
        const query = `
            INSERT INTO users (id, email, password_hash, role)
            VALUES (?, ?, ?, ?)
        `;

        try {
            await pool.execute(query, [
                safe(id),
                safe(email),
                safe(passwordHash),
                safe(role)
            ]);
            return { id, email, role };
        } catch (err) {
            console.error('❌ Error in User.create:', err.message);
            throw err;
        }
    },

    // 🔹 Create user with verification token
    createWithVerification: async (email, passwordHash, role, verificationToken) => {
        const id = uuidv4();
        const query = `
            INSERT INTO users (id, email, password_hash, role, is_verified, verification_token)
            VALUES (?, ?, ?, ?, ?, ?)
        `;

        try {
            await pool.execute(query, [
                safe(id),
                safe(email),
                safe(passwordHash),
                safe(role),
                false,
                safe(verificationToken)
            ]);

            return { id, email, role };
        } catch (err) {
            console.error('❌ Error in User.createWithVerification:', err.message);
            throw err;
        }
    },

    // 🔹 Find user by email (with profile data)
    findByEmail: async (email) => {
        const query = `
            SELECT 
                u.id, u.email, u.password_hash, u.role, u.created_at,
                u.is_verified, u.verification_token,
                p.full_name, p.user_type, p.domain, p.resume_path
            FROM users u
            LEFT JOIN profiles p ON u.id = p.id
            WHERE u.email = ?
        `;

        try {
            const [rows] = await pool.execute(query, [safe(email)]);
            return rows.length > 0 ? rows[0] : null;
        } catch (err) {
            console.error('❌ Error in User.findByEmail:', err.message);
            throw err;
        }
    },

    // 🔹 Find user by ID (with profile data)
    findById: async (id) => {
        const query = `
            SELECT 
                u.id, u.email, u.role, u.created_at,
                u.is_verified, u.verification_token,
                p.full_name, p.user_type, p.domain, p.resume_path
            FROM users u
            LEFT JOIN profiles p ON u.id = p.id
            WHERE u.id = ?
        `;

        try {
            const [rows] = await pool.execute(query, [safe(id)]);
            return rows.length > 0 ? rows[0] : null;
        } catch (err) {
            console.error('❌ Error in User.findById:', err.message);
            throw err;
        }
    },

    // 🔹 Find user by verification token
    findByVerificationToken: async (token) => {
        const query = `SELECT * FROM users WHERE verification_token = ?`;

        try {
            const [rows] = await pool.execute(query, [safe(token)]);
            return rows.length > 0 ? rows[0] : null;
        } catch (err) {
            console.error('❌ Error in User.findByVerificationToken:', err.message);
            throw err;
        }
    },

    // 🔹 Mark user as verified
    markAsVerified: async (userId) => {
        const query = `
            UPDATE users
            SET is_verified = ?, verification_token = NULL
            WHERE id = ?
        `;

        try {
            await pool.execute(query, [true, safe(userId)]);
        } catch (err) {
            console.error('❌ Error in User.markAsVerified:', err.message);
            throw err;
        }
    }
};

module.exports = User;

