import { isEmailConfigured } from "../config/email.js";
import { sendEmail } from "./sendEmail.js";

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizeWebsiteUrl(url) {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function resolveCompanyBranding(companyUser, companyProfile) {
  const companyName =
    companyProfile?.companyName?.trim() ||
    companyUser?.name?.trim() ||
    "Hiring Team";
  const clientBase = (process.env.CLIENT_URL || "http://localhost:5173").replace(
    /\/$/,
    ""
  );

  return {
    companyName,
    fromName: `${companyName} via Brighter`,
    replyTo: companyUser?.email || undefined,
    website: normalizeWebsiteUrl(companyProfile?.website),
    location: companyProfile?.location?.trim() || "",
    industry: companyProfile?.industry?.trim() || "",
    logo: companyProfile?.logo?.trim() || "",
    jobsUrl: `${clientBase}/jobs`,
  };
}

function buildCompanyEmailLayout({
  branding,
  badgeLabel,
  badgeBg = "#eff6ff",
  badgeColor = "#1d4ed8",
  heading,
  candidateName,
  introText,
  detailsRows = [],
  ctaLabel = "View Application Status",
  closingNote,
}) {
  const safeName = escapeHtml(candidateName || "Candidate");
  const safeCompany = escapeHtml(branding.companyName);
  const safeHeading = escapeHtml(heading);
  const safeBadge = escapeHtml(badgeLabel);
  const safeIntro = escapeHtml(introText);
  const safeClosing = escapeHtml(closingNote);

  const rowsHtml = detailsRows
    .filter((row) => row?.value)
    .map(
      (row) => `
      <tr>
        <td style="padding: 8px 0; color: #64748b; font-size: 13px; width: 130px; vertical-align: top;">${escapeHtml(
          row.label
        )}</td>
        <td style="padding: 8px 0; color: #0f172a; font-size: 13px; font-weight: 600;">${escapeHtml(
          row.value
        )}</td>
      </tr>`
    )
    .join("");

  const logoHtml = branding.logo
    ? `<img src="${escapeHtml(branding.logo)}" alt="${safeCompany}" style="width: 44px; height: 44px; border-radius: 10px; object-fit: cover; margin-right: 12px; vertical-align: middle;" />`
    : "";

  const websiteLinkHtml = branding.website
    ? `<p style="margin: 14px 0 0; font-size: 12px; color: #64748b;">Company website: <a href="${escapeHtml(
        branding.website
      )}" style="color: #2563eb; text-decoration: none;">${escapeHtml(
        branding.website
      )}</a></p>`
    : "";

  return `
    <div style="background-color: #f3f5f8; padding: 28px 16px; font-family: Arial, sans-serif; color: #1f2937;">
      <div style="max-width: 580px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #1d4ed8, #4338ca); padding: 22px 28px; color: #ffffff;">
          <div style="display: flex; align-items: center;">
            ${logoHtml}
            <div>
              <div style="font-size: 18px; font-weight: 700; line-height: 1.3;">${safeCompany}</div>
              ${
                branding.industry || branding.location
                  ? `<div style="font-size: 12px; color: #dbeafe; margin-top: 2px;">${escapeHtml(
                      [branding.industry, branding.location]
                        .filter(Boolean)
                        .join(" · ")
                    )}</div>`
                  : ""
              }
            </div>
          </div>
        </div>

        <div style="padding: 26px 28px;">
          <span style="display: inline-block; padding: 5px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; background-color: ${badgeBg}; color: ${badgeColor};">
            ${safeBadge}
          </span>

          <h2 style="margin: 14px 0 10px; font-size: 20px; color: #0f172a;">
            ${safeHeading}
          </h2>

          <p style="margin: 0 0 12px; font-size: 14px; line-height: 1.6; color: #334155;">
            Hi ${safeName},
          </p>

          <p style="margin: 0 0 18px; font-size: 14px; line-height: 1.6; color: #334155;">
            ${safeIntro}
          </p>

          ${
            rowsHtml
              ? `<table style="width: 100%; border-collapse: collapse; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px 16px; margin-bottom: 20px;">
                  <tbody>${rowsHtml}</tbody>
                </table>`
              : ""
          }

          <p style="margin: 0 0 22px; font-size: 14px; line-height: 1.6; color: #334155;">
            ${safeClosing}
          </p>

          <a href="${escapeHtml(
            branding.jobsUrl
          )}" style="display: inline-block; background-color: #2563eb; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 600; padding: 11px 22px; border-radius: 10px;">
            ${escapeHtml(ctaLabel)}
          </a>

          ${websiteLinkHtml}
        </div>

        <div style="border-top: 1px solid #e2e8f0; background-color: #f8fafc; padding: 16px 28px; font-size: 12px; color: #64748b; line-height: 1.5;">
          Best regards,<br />
          <strong style="color: #334155;">${safeCompany} Hiring Team</strong>
          ${
            branding.replyTo
              ? `<br />Reply directly to this email to contact ${escapeHtml(
                  branding.replyTo
                )}.`
              : ""
          }
        </div>
      </div>
    </div>
  `;
}

const STATUS_EMAIL_CONFIG = {
  reviewed: {
    subjectPrefix: "Application Under Review",
    badgeLabel: "Reviewed",
    badgeBg: "#eff6ff",
    badgeColor: "#1d4ed8",
    heading: "Your application has been reviewed",
    buildIntro: (jobTitle, companyName) =>
      `Our hiring team at ${companyName} has reviewed your application for the ${jobTitle} position.`,
    closingNote:
      "We appreciate your interest and will keep you updated as we move forward with next steps.",
  },
  shortlisted: {
    subjectPrefix: "Shortlisted",
    badgeLabel: "Shortlisted",
    badgeBg: "#eef2ff",
    badgeColor: "#4338ca",
    heading: "Great news — you have been shortlisted!",
    buildIntro: (jobTitle, companyName) =>
      `Congratulations! ${companyName} has shortlisted your application for the ${jobTitle} role.`,
    closingNote:
      "Our team may reach out directly via email regarding interview scheduling or next steps.",
  },
  accepted: {
    subjectPrefix: "Application Accepted",
    badgeLabel: "Accepted",
    badgeBg: "#ecfdf5",
    badgeColor: "#047857",
    heading: "Congratulations — your application was accepted!",
    buildIntro: (jobTitle, companyName) =>
      `We are pleased to share that your application for ${jobTitle} at ${companyName} has been accepted.`,
    closingNote:
      "You can reply directly to this email to coordinate onboarding or offer details with our team.",
  },
  rejected: {
    subjectPrefix: "Application Update",
    badgeLabel: "Not Selected",
    badgeBg: "#f1f5f9",
    badgeColor: "#475569",
    heading: "Update on your job application",
    buildIntro: (jobTitle, companyName) =>
      `Thank you for taking the time to apply for the ${jobTitle} position at ${companyName}.`,
    closingNote:
      "After careful consideration, we have decided to move forward with other candidates for this role. We appreciate your interest and wish you success in your job search.",
  },
};

/**
 * Send application confirmation email from the hiring company to the candidate.
 */
export async function sendApplicationReceivedEmail({
  candidate,
  job,
  companyUser,
  companyProfile,
  resumeLabel = "",
}) {
  if (!isEmailConfigured() || !candidate?.email || !job) {
    return { sent: false, skipped: true };
  }

  const branding = resolveCompanyBranding(companyUser, companyProfile);
  const subject = `Application Received: ${job.title} at ${branding.companyName}`;
  const introText = `Thank you for applying for the ${job.title} position at ${branding.companyName}. We have received your application and our hiring team will review your profile soon.`;
  const closingNote =
    "You can track your application progress anytime in the My Applications tab on Brighter.";

  const text = [
    `Hi ${candidate.name || "Candidate"},`,
    "",
    introText,
    "",
    `Role: ${job.title}`,
    job.department ? `Department: ${job.department}` : null,
    job.location ? `Location: ${job.location}` : null,
    job.employmentType ? `Type: ${job.employmentType}` : null,
    resumeLabel ? `Submitted Resume: ${resumeLabel}` : null,
    "",
    `${closingNote} (${branding.jobsUrl})`,
    "",
    `Best regards,`,
    `${branding.companyName} Hiring Team`,
  ]
    .filter((line) => line !== null)
    .join("\n");

  const html = buildCompanyEmailLayout({
    branding,
    badgeLabel: "Application Received",
    heading: `Thank you for applying to ${branding.companyName}`,
    candidateName: candidate.name,
    introText,
    detailsRows: [
      { label: "Position", value: job.title },
      { label: "Department", value: job.department },
      { label: "Location", value: job.location },
      { label: "Employment Type", value: job.employmentType },
      { label: "Attached Resume", value: resumeLabel },
      { label: "Applied On", value: new Date().toLocaleDateString() },
    ],
    ctaLabel: "Track My Application",
    closingNote,
  });

  await sendEmail({
    to: candidate.email,
    fromName: branding.fromName,
    replyTo: branding.replyTo,
    subject,
    text,
    html,
  });

  return { sent: true };
}

/**
 * Send application status update email from the hiring company to the candidate.
 */
export async function sendApplicationStatusEmail({
  candidate,
  job,
  companyUser,
  companyProfile,
  status,
}) {
  const config = STATUS_EMAIL_CONFIG[status];
  if (!config || !isEmailConfigured() || !candidate?.email || !job) {
    return { sent: false, skipped: true };
  }

  const branding = resolveCompanyBranding(companyUser, companyProfile);
  const subject = `${config.subjectPrefix}: ${job.title} at ${branding.companyName}`;
  const introText = config.buildIntro(job.title, branding.companyName);

  const text = [
    `Hi ${candidate.name || "Candidate"},`,
    "",
    introText,
    "",
    `Role: ${job.title}`,
    `Current Status: ${config.badgeLabel}`,
    job.location ? `Location: ${job.location}` : null,
    "",
    config.closingNote,
    `View status: ${branding.jobsUrl}`,
    "",
    `Best regards,`,
    `${branding.companyName} Hiring Team`,
  ]
    .filter((line) => line !== null)
    .join("\n");

  const html = buildCompanyEmailLayout({
    branding,
    badgeLabel: config.badgeLabel,
    badgeBg: config.badgeBg,
    badgeColor: config.badgeColor,
    heading: config.heading,
    candidateName: candidate.name,
    introText,
    detailsRows: [
      { label: "Position", value: job.title },
      { label: "Company", value: branding.companyName },
      { label: "Location", value: job.location },
      { label: "Status", value: config.badgeLabel },
    ],
    ctaLabel: "View Application Details",
    closingNote: config.closingNote,
  });

  await sendEmail({
    to: candidate.email,
    fromName: branding.fromName,
    replyTo: branding.replyTo,
    subject,
    text,
    html,
  });

  return { sent: true };
}
