const express = require('express');
const router = express.Router();
const recruiterController = require('../controllers/recruiter.controller');

// 🧩 Try to load authentication middleware
let authenticate;
try {
  // Try default export first
  const authMiddleware = require('../middleware/auth.middleware');
  authenticate =
    authMiddleware.authenticate ||
    authMiddleware ||
    ((req, res, next) => next());
  console.log('✅ Auth middleware successfully loaded.');
} catch (err) {
  console.warn('⚠️ Could not load auth.middleware.js — continuing without auth.');
  authenticate = (req, res, next) => next();
}

console.log('✅ recruiter.routes.js loaded');

// ✅ Route for recruiter to view applicant profile
router.get(
  '/applicant-profile/:applicantId',
  authenticate, // will only work if middleware is valid
  recruiterController.getApplicantProfile
);

module.exports = router;


