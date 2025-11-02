const Profile = require('../models/profile.model');
const User = require('../models/user.model');

exports.getApplicantProfile = async (req, res) => {
  try {
    const { applicantId } = req.params;

    const profile = await Profile.findById(applicantId);
    if (!profile) {
      return res.status(404).json({ message: 'Applicant not found' });
    }

    // Fetch user info for email, etc.
    const user = await User.findById(applicantId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const data = {
      id: applicantId,
      full_name: profile.full_name,
      domain: profile.domain,
      linkedin_url: profile.linkedin_url,
      github_url: profile.github_url,
      twitter_url: profile.twitter_url,
      portfolio_url: profile.portfolio_url,
      resume_path: profile.resume_path,
      email: user.email,
    };

    res.status(200).json({ profile: data });
  } catch (error) {
    console.error('❌ Error fetching applicant profile:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

