const nodemailer = require("nodemailer");

/**
 * Send Email Verification OTP / Code
 * @param {string} toEmail - Recipient email address
 * @param {string} otpCode - 6-digit verification code
 * @param {string} name - User's name
 */
async function sendEmailOtp(toEmail, otpCode, name = "Valued Customer") {
  console.log(`\n========================================`);
  console.log(`📧 EMAIL VERIFICATION DISPATCH`);
  console.log(`👤 To: ${name} <${toEmail}>`);
  console.log(`🔐 Verification Code (OTP): ${otpCode}`);
  console.log(`⏰ Expiry: 10 minutes`);
  console.log(`========================================\n`);

  // Check if SMTP configuration exists in environment
  const smtpHost = process.env.SMTP_HOST || process.env.EMAIL_HOST;
  const smtpPort = process.env.SMTP_PORT || process.env.EMAIL_PORT || 587;
  const smtpUser = process.env.SMTP_USER || process.env.EMAIL_USER;
  const smtpPass = process.env.SMTP_PASS || process.env.EMAIL_PASS || process.env.EMAIL_PASSWORD;
  const fromEmail = process.env.EMAIL_FROM || smtpUser || "no-reply@getyourprojectdone.in";

  if (smtpHost && smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number(smtpPort),
        secure: Number(smtpPort) === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      const mailOptions = {
        from: `"KitsIndia - GetYourProjectDone" <${fromEmail}>`,
        to: toEmail,
        subject: `${otpCode} is your Email Verification Code for KitsIndia`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; rounded-radius: 8px;">
            <div style="text-align: center; margin-bottom: 20px;">
              <h2 style="color: #003e8b; margin: 0;">Welcome to KitsIndia!</h2>
              <p style="color: #666; font-size: 14px;">Your premier hub for engineering and DIY project kits</p>
            </div>
            <div style="background-color: #f8fafc; border-left: 4px solid #003e8b; padding: 15px; margin-bottom: 20px;">
              <p style="margin: 0; color: #333; font-size: 14px;">Hello <strong>${name}</strong>,</p>
              <p style="margin: 8px 0 0; color: #555; font-size: 14px;">Please use the verification code below to verify your email address and complete your registration.</p>
            </div>
            <div style="text-align: center; margin: 30px 0;">
              <span style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #003e8b; background: #e8f0fe; padding: 12px 24px; border-radius: 6px; border: 1px dashed #003e8b;">
                ${otpCode}
              </span>
              <p style="color: #888; font-size: 12px; margin-top: 10px;">This code is valid for 10 minutes.</p>
            </div>
            <p style="color: #666; font-size: 12px; line-height: 1.5;">If you did not initiate this registration, please disregard this email.</p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
            <p style="color: #999; font-size: 11px; text-align: center; margin: 0;">
              &copy; ${new Date().getFullYear()} KitsIndia / GetYourProjectDone. All rights reserved.
            </p>
          </div>
        `,
      };

      const info = await transporter.sendMail(mailOptions);
      console.log(`✅ Real email delivered: ${info.messageId}`);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.warn(`⚠️ SMTP send failed, but OTP is logged:`, error.message);
      return { success: true, warning: error.message };
    }
  }

  return { success: true, simulated: true };
}

module.exports = { sendEmailOtp };
