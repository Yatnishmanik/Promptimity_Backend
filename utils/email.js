const nodemailer = require('nodemailer');

const sendCredentialEmail = async (email, username) => {
  try {
    // Determine user from environment variables
    const user = process.env.EMAIL_USER;
    const pass = process.env.EMAIL_PASS;
    const host = process.env.EMAIL_HOST || 'smtp.gmail.com';
    const port = process.env.EMAIL_PORT || 587;

    if (!user || !pass) {
      console.warn('EMAIL_USER or EMAIL_PASS is not set in environment variables. Email sending skipped.');
      return;
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user,
        pass,
      },
    });

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f9f9f9; padding: 20px; border-radius: 8px;">
        <h2 style="color: #2b6cb0;">Welcome to Promptimity!</h2>
        <p>Hi <strong>${username}</strong>,</p>
        <p>Thank you for signing up. Your account has been successfully created.</p>
        
        <div style="background-color: #ffffff; padding: 15px; border-radius: 6px; border: 1px solid #e2e8f0; margin-top: 20px;">
          <h3 style="margin-top: 0; color: #4a5568;">Your API Credentials</h3>
          <p style="margin-bottom: 5px;"><strong>API Key:</strong></p>
          <code style="display: block; background-color: #edf2f7; padding: 10px; border-radius: 4px; word-break: break-all;">${process.env.API_KEY}</code>
          
          <p style="margin-top: 15px; margin-bottom: 5px;"><strong>Default Target Model ID:</strong></p>
          <code style="display: block; background-color: #edf2f7; padding: 10px; border-radius: 4px;">${process.env.TARGET_MODEL}</code>
        </div>
        
        <p style="margin-top: 20px; font-size: 0.9em; color: #718096;">
          Keep your API key secure. You can update your Target Model ID anytime from your dashboard settings.
        </p>
        
        <p style="margin-top: 30px;">Best regards,<br/><strong>The Promptimity Team</strong></p>
      </div>
    `;

    const mailOptions = {
      from: `"Promptimity" <${user}>`,
      to: email,
      subject: 'Welcome to Promptimity - Your API Credentials',
      html: htmlContent,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Email sent successfully to ${email} (Message ID: ${info.messageId})`);
  } catch (error) {
    console.error('Error sending credential email:', error);
  }
};

const sendPasswordResetEmail = async (email, username, resetUrl) => {
  try {
    const user = process.env.EMAIL_USER;
    const pass = process.env.EMAIL_PASS;
    const host = process.env.EMAIL_HOST || 'smtp.gmail.com';
    const port = process.env.EMAIL_PORT || 587;

    if (!user || !pass) {
      console.warn('EMAIL_USER or EMAIL_PASS is not set. Email sending skipped.');
      return;
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass },
    });

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f9f9f9; padding: 20px; border-radius: 8px;">
        <h2 style="color: #2b6cb0;">Password Reset Request</h2>
        <p>Hi <strong>${username}</strong>,</p>
        <p>You recently requested to reset your password for your Promptimity account. Click the button below to reset it. This password reset is only valid for the next 10 minutes.</p>
        
        <div style="text-align: center; margin-top: 30px; margin-bottom: 30px;">
          <a href="${resetUrl}" style="background-color: #3182ce; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Reset Password</a>
        </div>
        
        <p style="font-size: 0.9em; color: #718096;">
          If you did not request a password reset, please ignore this email or contact support if you have questions.
        </p>
        
        <p style="margin-top: 30px;">Best regards,<br/><strong>The Promptimity Team</strong></p>
      </div>
    `;

    const mailOptions = {
      from: `"Promptimity" <${user}>`,
      to: email,
      subject: 'Promptimity - Password Reset',
      html: htmlContent,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Password reset email sent to ${email} (Message ID: ${info.messageId})`);
  } catch (error) {
    console.error('Error sending password reset email:', error);
  }
};

module.exports = {
  sendCredentialEmail,
  sendPasswordResetEmail
};
