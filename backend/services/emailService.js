const nodemailer = require("nodemailer");

function buildResetEmailHtml(name, code) {
  const safeName = name || "there";
  return `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
    <h2 style="margin: 0 0 12px; color: #1e3a8a;">CareerPilot AI — Password Reset</h2>
    <p style="color: #334155; font-size: 15px; line-height: 1.6;">
      Hi ${safeName},<br/>
      Use the 6-character verification code below to reset your CareerPilot AI password. This code expires in <strong>15 minutes</strong>.
    </p>
    <div style="margin: 22px 0; padding: 16px; text-align: center; background: #eef2ff; border: 1px dashed #4f46e5; border-radius: 10px;">
      <span style="font-family: monospace; font-size: 28px; font-weight: 800; letter-spacing: 6px; color: #312e81;">${code}</span>
    </div>
    <p style="color: #64748b; font-size: 13px; line-height: 1.5;">
      If you did not request a password reset, you can safely ignore this email.
    </p>
  </div>`;
}

function formatIcsDate(date) {
  return new Date(date).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function escapeIcsText(val = "") {
  return String(val)
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function buildInterviewIcs(interview) {
  const start = new Date(interview.interviewDate);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const uid = `careerpilot-interview-${interview._id}@careerpilot.ai`;
  const summary = `${interview.round || "Interview"}: ${interview.jobTitle} at ${interview.company}`;
  const locationVal =
    interview.interviewType === "Online"
      ? interview.meetingLink || "Online Meeting"
      : interview.location || interview.interviewType;
  const description = [
    `Company: ${interview.company}`,
    `Role: ${interview.jobTitle}`,
    `Round: ${interview.round || "Interview"}`,
    `Format: ${interview.interviewType}`,
    interview.meetingLink ? `Meeting Link: ${interview.meetingLink}` : "",
    interview.notes ? `Prep Notes: ${interview.notes}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CareerPilot AI//Interview Hub//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${formatIcsDate(new Date())}`,
    `DTSTART:${formatIcsDate(start)}`,
    `DTEND:${formatIcsDate(end)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(locationVal)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT60M",
    "ACTION:DISPLAY",
    "DESCRIPTION:Interview in 1 hour",
    "END:VALARM",
    "BEGIN:VALARM",
    "TRIGGER:-PT15M",
    "ACTION:DISPLAY",
    "DESCRIPTION:Interview in 15 minutes",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

function buildInterviewEmailHtml({ name, interview, heading, intro }) {
  const safeName = name || "there";
  const whenStr = new Date(interview.interviewDate).toLocaleString("en-IN", {
    dateStyle: "full",
    timeStyle: "short",
  });
  const linkRow = interview.meetingLink
    ? `<p style="margin: 8px 0;"><strong>Meeting Link:</strong> <a href="${interview.meetingLink}" style="color: #4f46e5;">${interview.meetingLink}</a></p>`
    : "";
  const locationRow = interview.location
    ? `<p style="margin: 8px 0;"><strong>Location:</strong> ${interview.location}</p>`
    : "";
  const notesRow = interview.notes
    ? `<p style="margin: 8px 0;"><strong>Prep Notes:</strong> ${interview.notes}</p>`
    : "";

  return `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
    <h2 style="margin: 0 0 10px; color: #1e3a8a;">${heading}</h2>
    <p style="color: #334155; font-size: 15px; line-height: 1.6;">Hi ${safeName},<br/>${intro}</p>
    <div style="margin: 18px 0; padding: 16px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; color: #1e293b; font-size: 14px;">
      <p style="margin: 6px 0;"><strong>Company:</strong> ${interview.company}</p>
      <p style="margin: 6px 0;"><strong>Role:</strong> ${interview.jobTitle}</p>
      <p style="margin: 6px 0;"><strong>Round:</strong> ${interview.round || "Interview"}</p>
      <p style="margin: 6px 0;"><strong>Date &amp; Time:</strong> ${whenStr}</p>
      <p style="margin: 6px 0;"><strong>Format:</strong> ${interview.interviewType}</p>
      ${linkRow}
      ${locationRow}
      ${notesRow}
    </div>
    <p style="color: #64748b; font-size: 13px; line-height: 1.5;">
      A calendar invite (<strong>interview.ics</strong>) is attached — open it to add automatic 1-hour &amp; 15-minute reminders to Google Calendar or Outlook.
    </p>
  </div>`;
}

async function sendViaBrevo({ to, subject, html, text, attachments = [] }) {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const senderEmail = process.env.EMAIL_FROM?.trim() || process.env.SMTP_USER?.trim();
  if (!apiKey || !senderEmail) return null;

  const payload = {
    sender: { name: "CareerPilot AI", email: senderEmail },
    to: [{ email: to }],
    subject,
    htmlContent: html,
    textContent: text,
  };

  if (attachments.length > 0) {
    payload.attachment = attachments.map((a) => ({
      name: a.filename,
      content: Buffer.from(a.content, "utf8").toString("base64"),
    }));
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "api-key": apiKey,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Brevo error (${response.status}): ${errText}`);
  }
  return { provider: "brevo" };
}

async function sendViaResend({ to, subject, html, text, attachments = [] }) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return null;

  const from = process.env.EMAIL_FROM?.trim() || "CareerPilot AI <onboarding@resend.dev>";
  const payload = { from, to: [to], subject, html, text };
  if (attachments.length > 0) {
    payload.attachments = attachments.map((a) => ({
      filename: a.filename,
      content: Buffer.from(a.content, "utf8").toString("base64"),
    }));
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Resend error (${response.status}): ${errText}`);
  }
  return { provider: "resend" };
}

async function sendViaSmtp({ to, subject, html, text, attachments = [] }) {
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  if (!user || !pass) return null;

  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
  });

  await transporter.sendMail({
    from: process.env.EMAIL_FROM?.trim() || `"CareerPilot AI" <${user}>`,
    to,
    subject,
    text,
    html,
    attachments: attachments.map((a) => ({
      filename: a.filename,
      content: a.content,
      contentType: a.contentType || "text/calendar; charset=utf-8; method=PUBLISH",
    })),
  });

  return { provider: "smtp" };
}

async function dispatchEmail(payload) {
  const brevoResult = await sendViaBrevo(payload);
  if (brevoResult) return brevoResult;

  const resendResult = await sendViaResend(payload);
  if (resendResult) return resendResult;

  const smtpResult = await sendViaSmtp(payload);
  if (smtpResult) return smtpResult;

  return null;
}

function isEmailConfigured() {
  return Boolean(
    (process.env.BREVO_API_KEY?.trim() &&
      (process.env.EMAIL_FROM?.trim() || process.env.SMTP_USER?.trim())) ||
      process.env.RESEND_API_KEY?.trim() ||
      (process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim())
  );
}

async function sendPasswordResetEmail({ to, name, code }) {
  const subject = "CareerPilot AI — Password Reset Code";
  const text = `Hi ${name || "there"},\n\nYour CareerPilot AI password reset code is: ${code}\nThis code expires in 15 minutes.\n`;
  const html = buildResetEmailHtml(name, code);
  return dispatchEmail({ to, subject, html, text });
}

async function sendInterviewConfirmationEmail({ to, name, interview }) {
  const ics = buildInterviewIcs(interview);
  const whenStr = new Date(interview.interviewDate).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const subject = `Interview Scheduled: ${interview.jobTitle} at ${interview.company} (${whenStr})`;
  const text = `Hi ${name || "there"},\n\nYour ${interview.round || "interview"} with ${interview.company} for ${interview.jobTitle} is scheduled for ${whenStr} (${interview.interviewType}).\n${interview.meetingLink ? `Meeting Link: ${interview.meetingLink}\n` : ""}Open the attached calendar invite (.ics) for automatic reminders.`;
  const html = buildInterviewEmailHtml({
    name,
    interview,
    heading: "CareerPilot AI — Interview Scheduled",
    intro: "Your interview has been added to your Interview Hub. Here are the details:",
  });
  return dispatchEmail({
    to,
    subject,
    html,
    text,
    attachments: [{ filename: "interview.ics", content: ics }],
  });
}

async function sendInterviewReminderEmail({ to, name, interview }) {
  const ics = buildInterviewIcs(interview);
  const whenStr = new Date(interview.interviewDate).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const subject = `Reminder: Upcoming Interview with ${interview.company} (${whenStr})`;
  const text = `Hi ${name || "there"},\n\nReminder: Your ${interview.round || "interview"} with ${interview.company} for ${interview.jobTitle} is coming up on ${whenStr} (${interview.interviewType}).\n${interview.meetingLink ? `Meeting Link: ${interview.meetingLink}\n` : ""}Best of luck!`;
  const html = buildInterviewEmailHtml({
    name,
    interview,
    heading: "CareerPilot AI — Upcoming Interview Reminder",
    intro: "This is a friendly reminder that your scheduled interview is coming up within 24 hours:",
  });
  return dispatchEmail({
    to,
    subject,
    html,
    text,
    attachments: [{ filename: "interview.ics", content: ics }],
  });
}

module.exports = {
  isEmailConfigured,
  sendPasswordResetEmail,
  sendInterviewConfirmationEmail,
  sendInterviewReminderEmail,
};
