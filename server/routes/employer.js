// F3 Employer listing management and the employer side of F6 (applications, CVs, statuses).
import { Router } from 'express';
import { q, one, tx } from '../db.js';
import { requireApprovedEmployer, requireRole } from '../auth.js';
import { signedCvUrl } from '../storage.js';
import {
  ApiError, DAY, LEVELS, addDays, effectiveListingStatus, enforceLimit, isDateString, isUuid, listingClosedAt,
  pktDateOf, pktToday, text,
} from '../util.js';
import { skillsFor } from './listings.js';

const router = Router();
const NINETY_DAYS = 90 * DAY;

// REQ-F7-3 (b) / REQ-F6-5: employer Approved, listing not Removed, closed no more than 90 days ago.
export function employerCanSee(listing, employerStatus) {
  if (employerStatus !== 'approved' || listing.status === 'removed') return false;
  const closedAt = listingClosedAt(listing);
  return !closedAt || Date.now() - closedAt.getTime() <= NINETY_DAYS;
}

const NEXT = {
  submitted: ['under_review', 'rejected'],
  under_review: ['shortlisted', 'rejected'],
  shortlisted: ['accepted', 'rejected'],
  accepted: [],
  rejected: [],
};

async function validListingInput(body) {
  const title = text(body, 'title', 'a title', { min: 5, max: 100 });
  const description = text(body, 'description', 'a description', { min: 50, max: 3000 });
  const hours = Number(body?.weeklyHours);
  if (!Number.isInteger(hours) || hours < 1 || hours > 40) {
    throw new ApiError(400, 'Weekly hours must be a whole number from 1 to 40.', 'weeklyHours');
  }
  const level = body?.level;
  if (!LEVELS.includes(level)) throw new ApiError(400, 'Please choose an experience level.', 'level');
  const skillIds = Array.isArray(body?.skillIds) ? [...new Set(body.skillIds.map(Number))] : [];
  if (skillIds.length < 1 || skillIds.length > 5 || skillIds.some((n) => !Number.isInteger(n))) {
    throw new ApiError(400, 'Please choose between 1 and 5 skills.', 'skillIds');
  }
  const known = await q('select id from skills where id = any($1::int[])', [skillIds]);
  if (known.length !== skillIds.length) throw new ApiError(400, 'Please choose skills from the list.', 'skillIds');
  const deadline = body?.deadline;
  const today = pktToday();
  if (!isDateString(deadline) || deadline < addDays(today, 1) || deadline > addDays(today, 90)) {
    throw new ApiError(400, 'The deadline must be between 1 and 90 days from today.', 'deadline');
  }
  return { title, description, hours, level, skillIds, deadline };
}

async function ownListing(employerId, id) {
  if (!isUuid(id)) throw new ApiError(404, 'Not found.');
  const l = await one('select * from listings where id = $1 and employer_id = $2', [id, employerId]);
  if (!l) throw new ApiError(404, 'Not found.');
  return l;
}

function shapeListing(l, skills, appCount = 0) {
  return {
    id: l.id,
    title: l.title,
    description: l.description,
    weeklyHours: l.weekly_hours,
    level: l.experience_level,
    deadline: l.deadline,
    status: effectiveListingStatus(l),
    reason: l.status_reason,
    submittedAt: l.submitted_at,
    approvedAt: l.approved_at,
    skills: skills || [],
    applicationCount: appCount,
  };
}

// REQ-F1-17: only the status page and settings are reachable unless the employer is Approved.
router.get('/listings', requireRole('employer'), requireApprovedEmployer, async (req, res) => {
  const rows = await q(
    `select l.*, (select count(*)::int from applications a where a.listing_id = l.id) as app_count
       from listings l where l.employer_id = $1 order by l.created_at desc`,
    [req.user.id],
  );
  const skills = await skillsFor(rows.map((r) => r.id));
  res.json({ listings: rows.map((r) => shapeListing(r, skills[r.id], r.app_count)) });
});

router.get('/listings/:id', requireRole('employer'), requireApprovedEmployer, async (req, res) => {
  const l = await ownListing(req.user.id, req.params.id);
  const skills = await skillsFor([l.id]);
  res.json({ listing: shapeListing(l, skills[l.id]) });
});

router.post('/listings', requireRole('employer'), requireApprovedEmployer, async (req, res) => {
  const v = await validListingInput(req.body);
  await enforceLimit('listing_submit', req.user.id, 10, DAY, 'listing submissions a day');
  const listing = await tx(async (query) => {
    const [l] = await query(
      `insert into listings (employer_id, title, description, weekly_hours, experience_level, deadline)
       values ($1, $2, $3, $4, $5, $6) returning id`,
      [req.user.id, v.title, v.description, v.hours, v.level, v.deadline],
    );
    for (const s of v.skillIds) await query('insert into listing_skills (listing_id, skill_id) values ($1, $2)', [l.id, s]);
    return l;
  });
  res.status(201).json({ id: listing.id });
});

// REQ-F3-10 / Table 18: Pending, Approved or Rejected can be edited and go (back) to Pending review.
router.put('/listings/:id', requireRole('employer'), requireApprovedEmployer, async (req, res) => {
  const l = await ownListing(req.user.id, req.params.id);
  const status = effectiveListingStatus(l);
  if (!['pending', 'approved', 'rejected'].includes(status)) {
    throw new ApiError(400, `This listing is ${status} and can no longer be changed. To offer the work again, create a new listing.`);
  }
  const v = await validListingInput(req.body);
  await enforceLimit('listing_submit', req.user.id, 10, DAY, 'listing submissions a day');
  await tx(async (query) => {
    await query(
      `update listings set title = $1, description = $2, weekly_hours = $3, experience_level = $4, deadline = $5,
              status = 'pending', status_reason = null, submitted_at = now(), approved_at = null
        where id = $6`,
      [v.title, v.description, v.hours, v.level, v.deadline, l.id],
    );
    await query('delete from listing_skills where listing_id = $1', [l.id]);
    for (const s of v.skillIds) await query('insert into listing_skills (listing_id, skill_id) values ($1, $2)', [l.id, s]);
  });
  res.json({ ok: true });
});

router.post('/listings/:id/close', requireRole('employer'), requireApprovedEmployer, async (req, res) => {
  const l = await ownListing(req.user.id, req.params.id);
  const status = effectiveListingStatus(l);
  if (!['pending', 'approved', 'rejected'].includes(status)) {
    throw new ApiError(400, `This listing is already ${status}.`);
  }
  await q("update listings set status = 'closed', closed_at = now() where id = $1", [l.id]);
  res.json({ ok: true });
});

router.get('/listings/:id/applications', requireRole('employer'), requireApprovedEmployer, async (req, res) => {
  const l = await ownListing(req.user.id, req.params.id);
  if (!employerCanSee(l, req.user.employerStatus)) {
    return res.json({ listing: { id: l.id, title: l.title, status: effectiveListingStatus(l) }, applications: [], hidden: true });
  }
  const rows = await q(
    `select a.id, a.note, a.status, a.applied_at, a.cv_path, u.full_name, u.email
       from applications a join users u on u.id = a.student_id
      where a.listing_id = $1 order by a.applied_at asc`,
    [l.id],
  );
  res.json({
    listing: { id: l.id, title: l.title, status: effectiveListingStatus(l) },
    hidden: false,
    applications: rows.map((r) => ({
      id: r.id,
      studentName: r.full_name,
      appliedAt: r.applied_at,
      appliedDate: pktDateOf(r.applied_at),
      note: r.note,
      status: r.status,
      hasCv: Boolean(r.cv_path),
      nextStatuses: NEXT[r.status],
      // REQ-F6-9: the student's email only while Shortlisted or Accepted.
      studentEmail: ['shortlisted', 'accepted'].includes(r.status) ? r.email : null,
    })),
  });
});

async function visibleApplication(req) {
  if (!isUuid(req.params.id)) throw new ApiError(404, 'Not found.');
  const row = await one(
    `select a.id, a.status, a.cv_path, l.id as listing_id, l.status as listing_status, l.deadline, l.closed_at
       from applications a join listings l on l.id = a.listing_id
      where a.id = $1 and l.employer_id = $2`,
    [req.params.id, req.user.id],
  );
  if (!row) throw new ApiError(404, 'Not found.');
  const listing = { status: row.listing_status, deadline: row.deadline, closed_at: row.closed_at };
  if (!employerCanSee(listing, req.user.employerStatus)) throw new ApiError(404, 'Not found.');
  return row;
}

router.post('/applications/:id/status', requireRole('employer'), requireApprovedEmployer, async (req, res) => {
  const app = await visibleApplication(req);
  const next = req.body?.status;
  if (!NEXT[app.status].includes(next)) {
    throw new ApiError(400, 'That status change is not allowed. A status only moves forward one step, or to Rejected.');
  }
  const updated = await q(
    'update applications set status = $1, status_changed_at = now() where id = $2 and status = $3 returning id',
    [next, app.id, app.status],
  );
  if (!updated.length) throw new ApiError(409, 'This application was changed meanwhile. Please reload the page.');
  res.json({ ok: true, status: next });
});

router.get('/applications/:id/cv', requireRole('employer'), requireApprovedEmployer, async (req, res) => {
  const app = await visibleApplication(req);
  if (!app.cv_path) throw new ApiError(404, 'Not found.');
  res.json({ url: await signedCvUrl(app.cv_path) });
});

export default router;
