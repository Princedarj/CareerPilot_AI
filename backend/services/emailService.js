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

async function sendViaBrevo({ to, subject, html, text }) {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const senderEmail = process.env.EMAIL_FROM?.trim() || process.env.SMTP_USER?.trim();
  if (!apiKey || !senderEmail) return null;

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "api-key": apiKey,
    },
    body: JSON.stringify({
      sender: { name: "CareerPilot AI", email: senderEmail },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Brevo error (${response.status}): ${errText}`);
  }
  return { provider: "brevo" };
}

async function sendViaResend({ to, subject, html, text }) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return null;

  const from = process.env.EMAIL_FROM?.trim() || "CareerPilot AI <onboarding@resend.dev>";
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      html,
      text,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Resend error (${response.status}): ${errText}`);
  }
  return { provider: "resend" };
}

async function sendViaSmtp({ to, subject, html, text }) {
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
  });

  return { provider: "smtp" };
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

  const brevoResult = await sendViaBrevo({ to, subject, html, text });
  if (brevoResult) return brevoResult;

  const resendResult = await sendViaResend({ to, subject, html, text });
  if (resendResult) return resendResult;

  const smtpResult = await sendViaSmtp({ to, subject, html, text });
  if (smtpResult) return smtpResult;

  return null;
}

module.exports = {
  isEmailConfigured,
  sendPasswordResetEmail,
};
