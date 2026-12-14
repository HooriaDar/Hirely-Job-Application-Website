// F1 Accounts and roles: registration, login, logout, privacy consent, password reset.
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { q, one, tx } from '../db.js';
import { clearSessionCookie, createSession, endAllSessions, requireAuth } from '../auth.js';
import {
  ApiError, HOUR, PRIVACY_VERSION, countEvents, addEvent, enforceLimit, isEmail, isGikiEmail,
  normalizeEmail, password, sha256, text,
} from '../util.js';

const router = Router();
const BCRYPT_COST = 12; // REQ-F7-5: cost factor 10 or more
const DUMMY_HASH = bcrypt.hashSync('timing-protection-only', BCRYPT_COST);
const FIFTEEN_MIN = 15 * 60 * 1000;

export const hashPassword = (pw) => bcrypt.hash(pw, BCRYPT_COST);

function requireConsent(body) {
  if (body?.consent !== true) {
    throw new ApiError(400, 'Please read the privacy notice and tick the box to agree before signing up.', 'consent');
  }
}

async function ensureEmailFree(email) {
  const existing = await one('select id from users where email = $1', [email]);
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists. Log in or reset your password.', 'email');
  }
}

export async function describeUser(userId) {
  const u = await one(
    `select u.id, u.role, u.full_name, u.email, e.org_name, e.contact_person, e.description, e.website,
            e.status, e.status_reason, e.resubmitted,
            (select c.version from consent_records c where c.user_id = u.id
              order by c.consented_at desc limit 1) as consent_version
       from users u left join employers e on e.user_id = u.id where u.id = $1`,
    [userId],
  );
  if (!u) return null;
  return {
    id: u.id,
    role: u.role,
    fullName: u.full_name,
    email: u.email,
    needsPrivacy: u.consent_version !== PRIVACY_VERSION,
    employer: u.role === 'employer'
      ? {
          orgName: u.org_name,
          contactPerson: u.contact_person,
          description: u.description,
          website: u.website,
          status: u.status,
          reason: u.status_reason,
          resubmitted: u.resubmitted,
          canResubmit: u.status === 'rejected' && !u.resubmitted,
        }
      : null,
  };
}

export function validateEmployerDetails(body) {
  const orgName = text(body, 'orgName', 'the organization or person name', { min: 2, max: 100 });
  const contactPerson = text(body, 'contactPerson', 'the contact person', { min: 2, max: 100 });
  const description = text(body, 'description', 'a description', { min: 50, max: 1000 });
  const website = text(body, 'website', 'a website or public profile link', { max: 200 });
  let ok = website.startsWith('https://');
  try {
    const u = new URL(website);
    ok = ok && u.protocol === 'https:' && u.hostname.includes('.');
  } catch {
    ok = false;
  }
  if (!ok) throw new ApiError(400, 'The link must be a full web address that starts with https://', 'website');
  return { orgName, contactPerson, description, website };
}

router.post('/register/student', async (req, res) => {
  const body = req.body || {};
  const fullName = text(body, 'fullName', 'your full name', { min: 2, max: 100 });
  const email = normalizeEmail(body.email);
  if (!email) throw new ApiError(400, 'Please enter your GIKI email address.', 'email');
  if (!isGikiEmail(email)) {
    throw new ApiError(400, 'Sign-up is limited to GIKI student email addresses (ending in @giki.edu.pk).', 'email');
  }
  const pw = password(body, 'password', 'student');
  requireConsent(body);
  await ensureEmailFree(email);
  await enforceLimit('register_ip', req.ip, 5, HOUR, 'registrations an hour from this network');
  const hash = await hashPassword(pw);
  const user = await tx(async (query) => {
    const [u] = await query(
      `insert into users (role, full_name, email, password_hash, activated_at)
       values ('student', $1, $2, $3, now()) returning id, role`,
      [fullName, email, hash],
    );
    await query('insert into consent_records (user_id, version) values ($1, $2)', [u.id, PRIVACY_VERSION]);
    return u;
  });
  await createSession(res, user);
  res.status(201).json({ user: await describeUser(user.id) });
});

router.post('/register/employer', async (req, res) => {
  const body = req.body || {};
  const details = validateEmployerDetails(body);
  const email = normalizeEmail(body.email);
  if (!email || !isEmail(email)) throw new ApiError(400, 'Please enter a valid email address.', 'email');
  const pw = password(body, 'password', 'employer');
  requireConsent(body);
  if (body.terms !== true) {
    throw new ApiError(400, 'Please accept the employer terms to register.', 'terms');
  }
  await ensureEmailFree(email);
  await enforceLimit('register_ip', req.ip, 5, HOUR, 'registrations an hour from this network');
  const hash = await hashPassword(pw);
  const user = await tx(async (query) => {
    const [u] = await query(
      `insert into users (role, full_name, email, password_hash, activated_at)
       values ('employer', $1, $2, $3, now()) returning id, role`,
      [details.contactPerson, email, hash],
    );
    await query(
      `insert into employers (user_id, org_name, contact_person, description, website, status, terms_accepted_at)
       values ($1, $2, $3, $4, $5, 'pending', now())`,
      [u.id, details.orgName, details.contactPerson, details.description, details.website],
    );
    await query('insert into consent_records (user_id, version) values ($1, $2)', [u.id, PRIVACY_VERSION]);
    return u;
  });
  await createSession(res, user);
  res.status(201).json({ user: await describeUser(user.id) });
});

router.post('/login', async (req, res) => {
  const body = req.body || {};
  const email = normalizeEmail(body.email);
  const pw = typeof body.password === 'string' ? body.password : '';
  const general = new ApiError(401, 'The email or password is incorrect.');
  const blocked = new ApiError(429, 'Too many failed log-in attempts. Please wait 15 minutes and try again.');
  if (!email || !pw) throw new ApiError(400, 'Please enter your email and password.');

  // SEC-8: 5 failures per account and IP, or 20 per IP, in 15 minutes.
  const acctKey = `${req.ip}|${email}`;
  if ((await countEvents('login_fail_acct', acctKey, FIFTEEN_MIN)).n >= 5) throw blocked;
  if ((await countEvents('login_fail_ip', req.ip, FIFTEEN_MIN)).n >= 20) throw blocked;

  const user = await one('select id, role, password_hash from users where email = $1', [email]);
  const ok = await bcrypt.compare(pw, user ? user.password_hash : DUMMY_HASH);
  if (!user || !ok) {
    await addEvent('login_fail_acct', acctKey);
    await addEvent('login_fail_ip', req.ip);
    throw general;
  }
  await createSession(res, user);
  res.json({ user: await describeUser(user.id) });
});

router.post('/logout', async (req, res) => {
  if (req.sessionHash) await q('delete from sessions where id_hash = $1', [req.sessionHash]);
  clearSessionCookie(res);
  res.json({ ok: true });
});

router.get('/me', async (req, res) => {
  if (!req.user) return res.json({ user: null });
  res.json({ user: await describeUser(req.user.id) });
});

router.post('/privacy/accept', requireAuth, async (req, res) => {
  if (req.body?.consent !== true) throw new ApiError(400, 'Please tick the box to accept the privacy notice.', 'consent');
  await q('insert into consent_records (user_id, version) values ($1, $2)', [req.user.id, PRIVACY_VERSION]);
  res.json({ user: await describeUser(req.user.id) });
});

// REQ-F1-16 (adapted): the reset link is made by an administrator (no email service),
// works once, expires 30 minutes after it is made, and ends every session of the user.
router.post('/reset', async (req, res) => {
  const body = req.body || {};
  const token = typeof body.token === 'string' ? body.token : '';
  const invalid = new ApiError(400, 'This reset link is invalid, already used or expired. Please ask the Hirely team for a new one.');
  if (!token) throw invalid;
  const row = await one(
    `select t.id, t.user_id, u.role from reset_tokens t join users u on u.id = t.user_id
      where t.token_hash = $1 and t.used_at is null and t.expires_at > now()`,
    [sha256(token)],
  );
  if (!row) throw invalid;
  const pw = password(body, 'password', row.role);
  const hash = await hashPassword(pw);
  await tx(async (query) => {
    await query('update users set password_hash = $1 where id = $2', [hash, row.user_id]);
    await query('update reset_tokens set used_at = now() where user_id = $1 and used_at is null', [row.user_id]);
  });
  await endAllSessions(row.user_id);
  clearSessionCookie(res);
  res.json({ ok: true });
});

export default router;
