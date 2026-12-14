// Server-side sessions (SEC-15, REQ-F1-12) and role checks (REQ-F1-11, SEC-2).
import { q, one } from './db.js';
import { ApiError, PRIVACY_VERSION, randomToken, sha256 } from './util.js';

export const COOKIE = 'hirely_sid';
const MIN = 60 * 1000;
const LIMITS = {
  admin: { idle: 30 * MIN, absolute: 8 * 60 * MIN },
  default: { idle: 120 * MIN, absolute: 7 * 24 * 60 * MIN },
};

const limitsFor = (role) => (role === 'admin' ? LIMITS.admin : LIMITS.default);

function cookieOptions(maxAge) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge,
  };
}

export async function createSession(res, user) {
  const sid = randomToken();
  const { absolute } = limitsFor(user.role);
  await q('insert into sessions (id_hash, user_id, expires_at) values ($1, $2, $3)', [
    sha256(sid),
    user.id,
    new Date(Date.now() + absolute).toISOString(),
  ]);
  res.cookie(COOKIE, sid, cookieOptions(absolute));
}

export function clearSessionCookie(res) {
  res.clearCookie(COOKIE, { ...cookieOptions(undefined), maxAge: undefined });
}

export async function endAllSessions(userId) {
  await q('delete from sessions where user_id = $1', [userId]);
}

export async function loadSession(req, res, next) {
  const sid = req.cookies?.[COOKIE];
  if (!sid || typeof sid !== 'string') return next();
  const hash = sha256(sid);
  const s = await one(
    `select s.id_hash, s.last_active_at, s.expires_at, u.id, u.role, u.full_name, u.email,
            e.status as employer_status,
            (select c.version from consent_records c where c.user_id = u.id
              order by c.consented_at desc limit 1) as consent_version
       from sessions s
       join users u on u.id = s.user_id
       left join employers e on e.user_id = u.id
      where s.id_hash = $1`,
    [hash],
  );
  if (!s) {
    clearSessionCookie(res);
    return next();
  }
  const now = Date.now();
  const idleLimit = limitsFor(s.role).idle;
  if (new Date(s.expires_at).getTime() <= now || new Date(s.last_active_at).getTime() + idleLimit <= now) {
    await q('delete from sessions where id_hash = $1', [hash]);
    clearSessionCookie(res);
    return next();
  }
  if (now - new Date(s.last_active_at).getTime() > MIN) {
    await q('update sessions set last_active_at = now() where id_hash = $1', [hash]);
  }
  req.sessionHash = hash;
  req.user = {
    id: s.id,
    role: s.role,
    fullName: s.full_name,
    email: s.email,
    employerStatus: s.employer_status,
    needsPrivacy: s.consent_version !== PRIVACY_VERSION,
  };
  next();
}

const PRIVACY_FREE_PATHS = ['/api/auth/me', '/api/auth/logout', '/api/auth/privacy/accept'];

export function requireAuth(req, res, next) {
  if (!req.user) throw new ApiError(401, 'Please log in to continue.', undefined, 'LOGIN');
  if (req.user.needsPrivacy && !PRIVACY_FREE_PATHS.includes(req.originalUrl.split('?')[0])) {
    throw new ApiError(403, 'Please accept the updated privacy notice to continue.', undefined, 'PRIVACY');
  }
  next();
}

export const requireRole = (...roles) => [
  requireAuth,
  (req, res, next) => {
    if (!roles.includes(req.user.role)) throw new ApiError(403, 'You are not authorized to open this page.', undefined, 'FORBIDDEN');
    next();
  },
];

// REQ-F1-17: only an Approved employer can create listings, view applications, open CVs or change statuses.
export function requireApprovedEmployer(req, res, next) {
  if (req.user.employerStatus !== 'approved') {
    throw new ApiError(403, 'Your employer account must be approved by the administrator first.', undefined, 'NOT_APPROVED');
  }
  next();
}
