import nodemailer from "nodemailer";

export function getEmailCredentials() {
  const user =
    process.env.NODEMAILER_USER;
  const pass =
    process.env.NODEMAILER_PASSWORD;

  return {
    user: user.trim(),
    pass: pass.trim(),
  };
}

export function isEmailConfigured() {
  const { user, pass } = getEmailCredentials();
  return Boolean(user && pass);
}

export function createEmailTransporter() {
  const { user, pass } = getEmailCredentials();

  if (process.env.SMTP_HOST) {
    const port = Number.parseInt(process.env.SMTP_PORT || "465", 10);
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST.trim(),
      port,
      secure:  true,
      auth: { user, pass },
    });
  }

  return nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE || "gmail",
    auth: { user, pass },
  });
}

