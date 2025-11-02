const { pool } = require('../config/db');

// Helper to safely handle undefined → null
const safe = (val) => (val !== undefined ? val : null);

const Profile = {
  // Create a new profile (linked to user via same ID)
  create: async (userId, fullName, userType, domain = null, socials = {}) => {
    const {
      linkedin_url = null,
      github_url = null,
      portfolio_url = null,
      twitter_url = null
    } = socials;

    const query = `
      INSERT INTO profiles 
        (id, full_name, user_type, domain, linkedin_url, github_url, portfolio_url, twitter_url)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    try {
      await pool.execute(query, [
        safe(userId),
        safe(fullName),
        safe(userType),
        safe(domain),
        safe(linkedin_url),
        safe(github_url),
        safe(portfolio_url),
        safe(twitter_url)
      ]);

      return {
        id: userId,
        full_name: fullName,
        user_type: userType,
        domain,
        linkedin_url,
        github_url,
        portfolio_url,
        twitter_url
      };
    } catch (err) {
      console.error('❌ Error in Profile.create:', err.message);
      throw err;
    }
  },

  // Update profile safely (includes social links and resume)
  update: async (userId, updates) => {
    try {
      const fields = [];
      const values = [];

      if (updates.full_name !== undefined) {
        fields.push('full_name = ?');
        values.push(safe(updates.full_name));
      }
      if (updates.domain !== undefined) {
        fields.push('domain = ?');
        values.push(safe(updates.domain));
      }
      if (updates.resume_path !== undefined) {
        fields.push('resume_path = ?');
        values.push(safe(updates.resume_path));
      }
      if (updates.linkedin_url !== undefined) {
        fields.push('linkedin_url = ?');
        values.push(safe(updates.linkedin_url));
      }
      if (updates.github_url !== undefined) {
        fields.push('github_url = ?');
        values.push(safe(updates.github_url));
      }
      if (updates.portfolio_url !== undefined) {
        fields.push('portfolio_url = ?');
        values.push(safe(updates.portfolio_url));
      }
      if (updates.twitter_url !== undefined) {
        fields.push('twitter_url = ?');
        values.push(safe(updates.twitter_url));
      }

      if (fields.length === 0) return null;

      values.push(userId);
      const query = `UPDATE profiles SET ${fields.join(', ')} WHERE id = ?`;
      await pool.execute(query, values);

      return await Profile.findById(userId);
    } catch (err) {
      console.error('❌ Error in Profile.update:', err.message);
      throw err;
    }
  },

  // Find profile by user ID (raw profile table)
  findById: async (userId) => {
    const query = `SELECT * FROM profiles WHERE id = ?`;

    try {
      const [rows] = await pool.execute(query, [userId]);
      return rows.length > 0 ? rows[0] : null;
    } catch (err) {
      console.error('❌ Error in Profile.findById:', err.message);
      throw err;
    }
  },

  /**
   * findPublicById(applicantId)
   * Returns a recruiter-safe view of an applicant's profile:
   * - includes profile fields and social links
   * - includes the user's email from users table (for "contact" / pre-fill)
   * - DOES NOT include password_hash or other sensitive fields
   */
  findPublicById: async (userId) => {
    const query = `
      SELECT
        p.id,
        p.full_name,
        p.user_type,
        p.domain,
        p.resume_path,
        p.linkedin_url,
        p.github_url,
        p.portfolio_url,
        p.twitter_url,
        u.email AS user_email,
        u.role AS user_role,
        u.created_at AS user_created_at
      FROM profiles p
      LEFT JOIN users u ON p.id = u.id
      WHERE p.id = ?
    `;

    try {
      const [rows] = await pool.execute(query, [userId]);
      if (rows.length === 0) return null;

      // Normalize the returned object (consistent key names for frontend)
      const r = rows[0];
      return {
        id: r.id,
        full_name: r.full_name,
        user_type: r.user_type,
        domain: r.domain,
        resume_path: r.resume_path,
        socials: {
          linkedin_url: r.linkedin_url,
          github_url: r.github_url,
          portfolio_url: r.portfolio_url,
          twitter_url: r.twitter_url,
        },
        contact: {
          email: r.user_email,
          role: r.user_role
        },
        created_at: r.user_created_at
      };
    } catch (err) {
      console.error('❌ Error in Profile.findPublicById:', err.message);
      throw err;
    }
  }
};

module.exports = Profile;

