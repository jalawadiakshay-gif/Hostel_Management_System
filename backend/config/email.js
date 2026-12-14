import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import nodemailer from 'nodemailer';

const logoPath = fileURLToPath(new URL('../../frontend/src/assets/kle_logo.png', import.meta.url));
const logoAttachment = existsSync(logoPath)
  ? [{ filename: 'kle_logo.png', path: logoPath, cid: 'klelogo' }]
  : [];

const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}[character]));

const createTransporter = () => {
  const { EMAIL_HOST, EMAIL_USER, EMAIL_PASS, EMAIL_FROM } = process.env;
  const port = Number(process.env.EMAIL_PORT || 587);

  if (!EMAIL_HOST || !EMAIL_USER || !EMAIL_PASS || !EMAIL_FROM || !Number.isInteger(port)) {
    throw new Error('Email is not configured. Set EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASS, and EMAIL_FROM.');
  }

  return nodemailer.createTransport({
    host: EMAIL_HOST,
    port,
    secure: port === 465,
    auth: { user: EMAIL_USER, pass: EMAIL_PASS },
    // Fail fast instead of holding a request open (serverless functions time out).
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
};

// Base address of the web app, for links in emails. On Vercel the production
// domain is provided automatically; APP_URL overrides it.
export const appUrl = () => {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, '');
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return (process.env.FRONTEND_URL || 'http://localhost:5173').split(',')[0].trim().replace(/\/+$/, '');
};

export const isEmailConfigured = () => {
  const { EMAIL_HOST, EMAIL_USER, EMAIL_PASS, EMAIL_FROM } = process.env;
  return Boolean(EMAIL_HOST && EMAIL_USER && EMAIL_PASS && EMAIL_FROM);
};

// Development helper: with EMAIL_DEV_MODE=true (ignored in production) and no SMTP
// settings, emails are printed to the server console instead of being sent.
const isDevMode = () => process.env.EMAIL_DEV_MODE === 'true' && process.env.NODE_ENV !== 'production';

const sendEmail = async (mailOptions, context) => {
  if (!isEmailConfigured() && isDevMode()) {
    console.log(`📧 [EMAIL_DEV_MODE] ${context} email to ${mailOptions.to}: ${mailOptions.text}`);
    return { success: true, messageId: 'dev-mode' };
  }

  let transporter;
  try {
    transporter = createTransporter();
    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ ${context} email sent to ${mailOptions.to}`, info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`❌ Error sending ${context} email:`, error.message);
    return { success: false, error: error.message };
  } finally {
    transporter?.close();
  }
};

const header = (title) => `
  <div style="text-align:center;margin-bottom:24px">
    ${logoAttachment.length ? '<img src="cid:klelogo" alt="KLE Logo" style="max-width:100px;height:auto" />' : ''}
    <h1 style="font-size:20px;color:#b0100d;margin:12px 0 0">${title}</h1>
    <p style="font-size:14px;color:#666;margin:5px 0 0">Hostel Maintenance Portal</p>
  </div>
`;

const button = (href, label) => `
  <p style="text-align:center;margin:28px 0">
    <a href="${escapeHtml(href)}" style="background:#b0100d;color:#fff;text-decoration:none;padding:11px 22px;border-radius:6px;font-weight:bold;display:inline-block">${escapeHtml(label)}</a>
  </p>
`;

const wrapEmail = (content) => `
  <!doctype html>
  <html><body style="font-family:Arial,sans-serif;color:#333;background:#fff;margin:0;padding:20px">
    <div style="max-width:600px;margin:0 auto">
      ${content}
      <div style="text-align:center;font-size:12px;color:#888;margin-top:36px;border-top:1px solid #eee;padding-top:18px">
        KLE Technological University - Hostel Management System<br />This is an automated notification.
      </div>
    </div>
  </body></html>
`;

export const sendOTPEmail = async (email, otp, name = 'User', purpose = 'verify') => {
  const escapedName = escapeHtml(name);
  const attachments = [...logoAttachment];
  const isReset = purpose === 'reset';
  const title = isReset ? 'Password Reset' : 'Email Verification';
  const action = isReset ? 'reset your password' : 'verify your email address';

  return sendEmail({
    from: `"KLE Hostel Portal" <${process.env.EMAIL_FROM}>`,
    to: email,
    subject: `${title} - KLE Hostel Portal`,
    attachments,
    text: `Hello ${name}, use code ${otp} to ${action} on the KLE Hostel Portal. It is valid for 10 minutes. Do not share this code.`,
    html: wrapEmail(`
      ${header(title)}
      <hr style="border:0;border-top:1px solid #eee;margin:20px 0" />
      <p>Hello <strong>${escapedName}</strong>,</p>
      <p>Use the code below to ${action}:</p>
      <div style="background:#f8f9fa;border:1px solid #e1e4e8;border-radius:8px;padding:28px;text-align:center;margin:24px 0">
        <div style="font-size:13px;color:#666;text-transform:uppercase;letter-spacing:1px">Your verification code</div>
        <div style="font-family:monospace;font-size:32px;font-weight:bold;color:#b0100d;letter-spacing:5px;margin:14px 0">${escapeHtml(otp)}</div>
        <div style="font-size:13px;color:#888">Valid for 10 minutes</div>
      </div>
      <p style="font-size:13px;color:#856404;background:#fff3cd;padding:10px;border-radius:4px">Do not share this code with anyone.${isReset ? ' If you did not ask to reset your password, you can ignore this email.' : ''}</p>
    `),
  }, 'verification');
};

export const sendStatusUpdateEmail = async (
  email,
  complaintTitle,
  status,
  name = 'Student',
  complaintId = 'N/A',
  note = '',
  link = '',
) => {
  if (!status) return { success: false, error: 'Status is required.' };

  const safeStatus = escapeHtml(status);
  const safeTitle = escapeHtml(complaintTitle);
  const safeName = escapeHtml(name);
  const safeComplaintId = escapeHtml(complaintId);
  const normalizedStatus = String(status).toLowerCase();
  const statusColor = normalizedStatus.includes('resolved')
    ? '#10b981'
    : normalizedStatus.includes('progress') ? '#f59e0b' : '#6b7280';
  const followUp = normalizedStatus === 'resolved'
    ? 'Please verify the repair in your room.'
    : 'We are working on it.';

  return sendEmail({
    from: `"KLE Hostel Portal" <${process.env.EMAIL_FROM}>`,
    to: email,
    subject: `[#${complaintId}] Complaint Status Update`,
    attachments: [...logoAttachment],
    text: `Hello ${name}, complaint ${complaintId} (${complaintTitle}) is now ${status}.${note ? ` Note: ${note}` : ''} ${followUp}${link ? ` View it at ${link}` : ''}`,
    html: wrapEmail(`
      ${header('Complaint Status Update')}
      <hr style="border:0;border-top:1px solid #eee;margin:20px 0" />
      <p>Hello <strong>${safeName}</strong>,</p>
      <p>Your complaint status has been updated:</p>
      <div style="background:#f8f9fa;padding:22px;border-radius:8px;margin:24px 0;border:1px solid #eee">
        <p><strong>Complaint:</strong> ${safeTitle}</p>
        <p><strong>Status:</strong> <span style="color:${statusColor};font-weight:bold">${safeStatus}</span></p>
        <p><strong>Date:</strong> ${new Date().toLocaleDateString('en-IN')}</p>
        <p><strong>ID:</strong> #${safeComplaintId}</p>
        ${note ? `<p><strong>Note from the hostel office:</strong> ${escapeHtml(note)}</p>` : ''}
      </div>
      <p style="font-size:14px;color:#666">${followUp}</p>
      ${link ? button(link, 'View complaint') : ''}
    `),
  }, 'status update');
};

// A notice for the hostel office: a few labelled values, an optional list of
// complaints, and a link to the portal. Used for alerts and the daily summary.
export const sendNoticeEmail = async ({
  to,
  subject,
  title,
  intro,
  details = [],
  listHeading = '',
  items = [],
  link = '',
  linkLabel = 'Open the portal',
}) => {
  const recipients = Array.isArray(to) ? to.filter(Boolean) : [to].filter(Boolean);
  if (recipients.length === 0) return { success: false, error: 'No recipients.' };

  const text = [
    intro,
    ...details.map(([label, value]) => `${label}: ${value}`),
    ...(items.length ? [listHeading, ...items.map((item) => `- ${item}`)] : []),
    link ? `Open the portal: ${link}` : '',
  ].filter(Boolean).join('\n');

  return sendEmail({
    from: `"KLE Hostel Portal" <${process.env.EMAIL_FROM}>`,
    to: recipients.join(', '),
    subject,
    attachments: [...logoAttachment],
    text,
    html: wrapEmail(`
      ${header(escapeHtml(title))}
      <hr style="border:0;border-top:1px solid #eee;margin:20px 0" />
      <p>${escapeHtml(intro)}</p>
      ${details.length ? `
        <table style="width:100%;border-collapse:collapse;margin:20px 0">
          ${details.map(([label, value]) => `
            <tr>
              <td style="padding:8px 10px;border-bottom:1px solid #eee;color:#666">${escapeHtml(label)}</td>
              <td style="padding:8px 10px;border-bottom:1px solid #eee;font-weight:bold;text-align:right">${escapeHtml(value)}</td>
            </tr>`).join('')}
        </table>` : ''}
      ${items.length ? `
        <p style="margin-top:24px;font-weight:bold">${escapeHtml(listHeading)}</p>
        <ul style="padding-left:20px;color:#333">
          ${items.map((item) => `<li style="margin:6px 0">${escapeHtml(item)}</li>`).join('')}
        </ul>` : ''}
      ${link ? button(link, linkLabel) : ''}
    `),
  }, subject);
};

export default createTransporter;
