const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const config = require('../config');
const User = require('../models/user.model');
const Profile = require('../models/profile.model');

const saltRounds = 10;

// ✅ REGISTER (skip email verification)
const register = async (userData) => {
    try {
        const { email, password, role, full_name, domain } = userData;

        // --- Basic validation ---
        if (!email || !password || !role || !full_name) {
            const err = new Error("All fields (email, password, role, full_name) are required.");
            err.status = 400;
            throw err;
        }

        if (!['applicant', 'recruiter'].includes(role)) {
            const err = new Error('Role must be either "applicant" or "recruiter"');
            err.status = 400;
            throw err;
        }

        // --- Check duplicate email ---
        const existing = await User.findByEmail(email);
        if (existing) {
            const err = new Error('Email already registered');
            err.status = 409;
            throw err;
        }

        // --- Hash password ---
        const passwordHash = await bcrypt.hash(password, saltRounds);

        // --- Create user ---
        const newUser = await User.create(email, passwordHash, role);

        // --- Mark as verified (manually update if column exists) ---
        try {
            await config.pool.execute(`UPDATE users SET is_verified = 1 WHERE id = ?`, [newUser.id]);
        } catch (err) {
            console.warn("⚠️ 'is_verified' column update failed (non-blocking):", err.message);
        }

        // --- Create profile ---
        await Profile.create(newUser.id, full_name, role, domain || null);

        // --- Fetch final user record (with profile details) ---
        const completeUser = await User.findById(newUser.id);
        delete completeUser.password_hash;

        return {
            message: 'Registration successful!',
            user: completeUser
        };

    } catch (error) {
        console.error("❌ Error in register():", error.message);
        throw error;
    }
};

// ✅ LOGIN (no verification required)
const login = async (email, password) => {
    try {
        if (!email || !password) {
            const err = new Error("Email and password are required");
            err.status = 400;
            throw err;
        }

        const user = await User.findByEmail(email);
        if (!user) {
            const err = new Error('Invalid email or password');
            err.status = 401;
            throw err;
        }

        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            const err = new Error('Invalid email or password');
            err.status = 401;
            throw err;
        }

        const token = jwt.sign(
            { id: user.id, role: user.role },
            config.jwt.secret,
            { expiresIn: config.jwt.expiresIn }
        );

        delete user.password_hash;
        return { token, user };
    } catch (error) {
        console.error("❌ Error in login():", error.message);
        throw error;
    }
};

// ✅ Dummy verifyEmail (disabled)
const verifyEmail = async () => {
    return { message: 'Email verification disabled' };
};

// ✅ Validate user ID
const validateUser = async (userId) => {
    return await User.findById(userId);
};

module.exports = {
    register,
    login,
    validateUser,
    verifyEmail,
};
