import { createHash, timingSafeEqual } from 'node:crypto';
import Complaint from '../models/Complaint.js';
import { notifyAdmins } from '../services/notifications.js';
import { sendError, fail } from '../utils/http.js';
import { DAY_MS } from '../utils/constants.js';

const APP_TIMEZONE = process.env.APP_TIMEZONE || 'Asia/Kolkata';
const formatDate = (date, options) => new Intl.DateTimeFormat('en-IN', { timeZone: APP_TIMEZONE, ...options }).format(date);

const digest = (value) => createHash('sha256').update(String(value)).digest();

// Scheduled jobs are called by Vercel Cron with "Authorization: Bearer <CRON_SECRET>".
// Without CRON_SECRET the jobs are disabled.
export const requireCronSecret = (req, res, next) => {
  const secret = process.env.CRON_SECRET;
  if (!secret) return fail(res, 503, 'Scheduled jobs are disabled: CRON_SECRET is not set.');
  const supplied = req.headers.authorization || '';
  if (!timingSafeEqual(digest(supplied), digest(`Bearer ${secret}`))) return fail(res, 401, 'Not authorized');
  return next();
};

// @desc    Email administrators a summary: open and overdue complaints, and the
//          last 24 hours of activity. Nothing is sent when there is nothing to report.
// @route   GET /api/cron/daily-digest
// @access  Vercel Cron (CRON_SECRET)
export const dailyDigest = async (req, res) => {
  try {
    const now = Date.now();
    const since = new Date(now - DAY_MS);
    const [open, raised, resolved] = await Promise.all([
      Complaint.listOpen(),
      Complaint.listSince('createdAt', since),
      Complaint.listSince('resolvedAt', since),
    ]);

    const overdue = open
      .filter((c) => Complaint.isOverdue(c, now))
      .sort((a, b) => Complaint.dueAtOf(a) - Complaint.dueAtOf(b));
    const summary = {
      open: open.length,
      pending: open.filter((c) => c.status === 'Pending').length,
      inProgress: open.filter((c) => c.status === 'In Progress').length,
      overdue: overdue.length,
      highPriorityOpen: open.filter((c) => c.priority === 'High').length,
      raisedLast24h: raised.length,
      resolvedLast24h: resolved.filter((c) => c.status === 'Resolved').length,
    };

    if (summary.open === 0 && summary.raisedLast24h === 0 && summary.resolvedLast24h === 0) {
      return res.status(200).json({ success: true, sent: false, reason: 'Nothing to report', summary });
    }

    const result = await notifyAdmins({
      subject: `Daily summary: ${summary.open} open, ${summary.overdue} overdue`,
      title: 'Daily complaint summary',
      intro: `Hostel complaints on ${formatDate(now, { dateStyle: 'full' })}.`,
      details: [
        ['Open complaints', summary.open],
        ['Pending (not started)', summary.pending],
        ['In progress', summary.inProgress],
        ['Overdue', summary.overdue],
        ['Open high-priority', summary.highPriorityOpen],
        ['Raised in the last 24 hours', summary.raisedLast24h],
        ['Resolved in the last 24 hours', summary.resolvedLast24h],
      ],
      listHeading: overdue.length > 10 ? 'Most overdue (first 10)' : 'Overdue complaints',
      items: overdue.slice(0, 10).map((c) => (
        `${c.complaintId} - ${c.title} (${c.priority}, ${c.hostelName} ${c.block}-${c.roomNumber}), `
        + `due ${formatDate(Complaint.dueAtOf(c), { dateStyle: 'medium', timeStyle: 'short' })}`
      )),
    });

    return res.status(200).json({ success: true, sent: result.success, summary });
  } catch (error) {
    return sendError(res, error, 'Daily digest');
  }
};
