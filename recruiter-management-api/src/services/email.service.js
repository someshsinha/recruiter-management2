const nodemailer = require('nodemailer');
const config = require('../config');

// Create transporter
const transporter = nodemailer.createTransport({
    host: config.email.host,
    port: config.email.port,
    secure: config.email.secure,
    auth: config.email.auth,
});

// Send application status email
const sendApplicationStatusEmail = async (toEmail, applicantName, jobTitle, status) => {
    const statusMessages = {
        applied: {
            subject: 'Application Received',
            message: `Your application for ${jobTitle} has been received and is under review.`
        },
        screening: {
            subject: 'Application Under Review',
            message: `Your application for ${jobTitle} is being screened by our team.`
        },
        interview: {
            subject: 'Interview Invitation',
            message: `Congratulations! You've been selected for an interview for ${jobTitle}.`
        },
        offer: {
            subject: 'Job Offer',
            message: `Congratulations! We're pleased to offer you the position of ${jobTitle}.`
        },
        rejected: {
            subject: 'Application Update',
            message: `Thank you for your interest in ${jobTitle}. Unfortunately, we've decided to move forward with other candidates.`
        },
        hired: {
            subject: 'Welcome to the Team!',
            message: `Welcome aboard! Your application for ${jobTitle} has been finalized.`
        },
    };

    const statusInfo = statusMessages[status] || statusMessages.applied;

    const mailOptions = {
        from: `"${config.email.from.name}" <${config.email.from.email}>`,
        to: toEmail,
        subject: statusInfo.subject,
        html: `
            <div style="font-family: Arial, sans-serif; line-height: 1.6; max-width: 600px; margin: 0 auto;">
                <h2>Application Status Update</h2>
                <p>Hi ${applicantName},</p>
                <p>${statusInfo.message}</p>
                <hr />
                <p><strong>Job Position:</strong> ${jobTitle}</p>
                <p><strong>Status:</strong> ${status.toUpperCase()}</p>
                <hr />
                <p>Thank you for using our platform!</p>
            </div>
        `,
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`✅ Email sent to ${toEmail} - Status: ${status}`);
    } catch (error) {
        console.error(`❌ Failed to send email to ${toEmail}:`, error);
        throw error;
    }
};

module.exports = {
    sendApplicationStatusEmail,
};
