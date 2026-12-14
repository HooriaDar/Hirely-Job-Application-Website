import crypto from 'node:crypto';
import { q, one } from './db.js';

export const PRIVACY_VERSION = '1.0';

// SRS Table 8: the fixed list of skill tags.
export const SKILL_GROUPS = {
  Software: ['Web Development', 'Mobile App Development', 'Python', 'Java', 'C/C++', 'Data Analysis', 'Machine Learning'],
  'Design and media': ['UI/UX Design', 'Graphic Design', 'Video Editing'],
  'Writing and language': ['Content Writing', 'Copywriting', 'Translation'],
  'Business and support': [
    'Social Media Management', 'Digital Marketing', 'Data Entry', 'Customer Support',
    'Virtual Assistance', 'Research Assistance', 'Tutoring',
  ],
};

export const LEVELS = ['beginner', 'intermediate', 'advanced'];
export const REPORT_REASONS = [
  'Suspected scam',
  'Asked me for money or bank details',
  'Misleading details',
  'Inappropriate content',
  'Other',
];
export const POST_REPORT_REASONS = ['Spam', 'Offensive', 'Scam or asks for money', 'Other'];

export class ApiError extends Error {
  constructor(status, message, field, code) {
    super(message);
    this.status = status;
    this.field = field;
    this.code = code;
  }
}

export const notFound = (message = 'Not found.') => new ApiError(404, message);

export function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function randomToken() {
  return crypto.randomBytes(32).toString('base64url'); // 256 bits
}

export const isUuid = (v) => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

// ---------- Validation (SEC-6). Limits are checked after trimming (Section 1.2). ----------

export function text(body, field, label, { min = 0, max, required = true } = {}) {
  const raw = body?.[field];
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!value) {
    if (required) throw new ApiError(400, `Please enter ${label}.`, field);
    return '';
  }
  if (value.length < min || (max && value.length > max)) {
    const range = max ? `${min} to ${max.toLocaleString('en-US')}` : `at least ${min}`;
    throw new ApiError(400, `${capitalize(label)} must be ${range} characters long.`, field);
  }
  return value;
}

export function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function reason(body, field = 'reason') {
  return text(body, field, 'a reason', { min: 10, max: 500 });
}

export function password(body, field, role) {
  const value = typeof body?.[field] === 'string' ? body[field] : '';
  const min = role === 'admin' ? 12 : 8;
  if (value.length < min || value.length > 64) {
    throw new ApiError(400, `Your password must be ${min} to 64 characters long.`, field);
  }
  return value;
}

export function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

export function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254;
}

// REQ-F1-2: exactly one "@", domain exactly giki.edu.pk (any case), no "+" in the local part.
export function isGikiEmail(value) {
  const parts = value.split('@');
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  return local.length > 0 && !local.includes('+') && domain.toLowerCase() === 'giki.edu.pk' && /^[^\s]+$/.test(local);
}

// ---------- Dates in Pakistan Standard Time (UTC+5), OR-9, OR-12 ----------

export function pktToday() {
  return new Date(Date.now() + 5 * 3600 * 1000).toISOString().slice(0, 10);
}

export function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function pktDateOf(timestamp) {
  return new Date(new Date(timestamp).getTime() + 5 * 3600 * 1000).toISOString().slice(0, 10);
}

export function isDateString(v) {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`))
    && new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) === v;
}

export function fmtPkt(timestamp) {
  return new Date(timestamp).toLocaleString('en-GB', {
    timeZone: 'Asia/Karachi', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

// A listing whose saved status is pending/approved/rejected counts as Closed
// from 00:00 PKT the day after its deadline (REQ-F3-9).
export function effectiveListingStatus(listing, today = pktToday()) {
  if (['pending', 'approved', 'rejected'].includes(listing.status) && listing.deadline < today) return 'closed';
  return listing.status;
}

// End of the listing's life for the 90-day CV rule (REQ-F7-3).
export function listingClosedAt(listing) {
  if (listing.closed_at) return new Date(listing.closed_at);
  if (effectiveListingStatus(listing) === 'closed') {
    return new Date(`${addDays(listing.deadline, 1)}T00:00:00+05:00`);
  }
  return null;
}

// ---------- Rate limits (SEC-8, SEC-13) ----------

export async function countEvents(kind, key, windowMs) {
  const row = await one(
    `select count(*)::int as n, min(created_at) as oldest from rate_events
     where kind = $1 and key = $2 and created_at > now() - ($3::int * interval '1 millisecond')`,
    [kind, key, windowMs],
  );
  return { n: row.n, oldest: row.oldest };
}

export async function addEvent(kind, key) {
  await q('insert into rate_events (kind, key) values ($1, $2)', [kind, key]);
}

const HOUR = 3600 * 1000;
export const DAY = 24 * HOUR;

export async function enforceLimit(kind, key, limit, windowMs, what) {
  const { n, oldest } = await countEvents(kind, key, windowMs);
  if (n >= limit) {
    const retry = new Date(new Date(oldest).getTime() + windowMs);
    throw new ApiError(429, `You have reached the limit of ${limit} ${what}. Please try again after ${fmtPkt(retry)} (PKT).`);
  }
  await addEvent(kind, key);
}

export { HOUR };

export async function logAdminAction(query, adminId, action, targetType, targetId, reasonText = null) {
  await query(
    'insert into admin_actions (admin_id, action, target_type, target_id, reason) values ($1, $2, $3, $4, $5)',
    [adminId, action, targetType, targetId, reasonText],
  );
}
