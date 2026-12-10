import {
  createEmailTransporter,
  getEmailCredentials,
  isEmailConfigured,
} from "../config/email.js";

/**
 * Sends an email using Nodemailer credentials loaded from .env.
 */
export async function sendEmail({ to, subject, text, html, replyTo, fromName }) {
  if (!isEmailConfigured()) {
    const err = new Error(
      "Email service is not configured."
    );
    err.statusCode = 503;
    throw err;
  }

  const { user } = getEmailCredentials();
  const transporter = createEmailTransporter();

  const resolvedFromName = String(
    fromName || process.env.EMAIL_FROM_NAME || "Brighter"
  )
    .replace(/"/g, "")
    .trim();

  return transporter.sendMail({
    from: `"${resolvedFromName || "Brighter"}" <${user}>`,
    to,
    ...(replyTo ? { replyTo } : {}),
    subject,
    text,
    html,
  });
}
