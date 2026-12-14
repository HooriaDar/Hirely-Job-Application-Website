// Administrator: F2 verification and suspension, F8 reports and removal, F10 mentor list,
// F11 moderation, the action log (REQ-F2-9, REQ-F8-9) and admin-issued password reset links.
import { Router } from 'express';
import { q, one, tx } from '../db.js';
import { requireRole } from '../auth.js';
import {
  ApiError, HOUR, effectiveListingStatus, enforceLimit, isDateString, isUuid, logAdminAction, normalizeEmail,
  pktToday, randomToken, reason, sha256, text, isEmail,
} from '../util.js';
import { skillsFor } from './listings.js';

const router = Router();
router.use(requireRole('admin'));

const uuidParam = (req) => {
  if (!isUuid(req.params.id)) throw new ApiError(404, 'Not found.');
  return req.params.id;
};

// ---------- Employers (REQ-F2-1, F2-2, F2-8) ----------

router.get('/employers', async (req, res) => {
  const rows = await q(
    `select e.user_id, e.org_name, e.contact_person, e.description, e.website, e.status, e.status_reason,
            e.resubmitted, e.submitted_at, u.email, u.created_at,
            (select count(*)::int from listings l where l.employer_id = e.user_id) as listing_count
       from employers e join users u on u.id = e.user_id
      order by e.submitted_at asc`,
  );
  res.json({
    employers: rows.map((r) => ({
      id: r.user_id,
      orgName: r.org_name,
      contactPerson: r.contact_person,
      description: r.description,
      website: r.website,
      email: r.email,
      status: r.status,
      reason: r.status_reason,
      resubmitted: r.resubmitted,
      submittedAt: r.submitted_at,
      listingCount: r.listing_count,
    })),
  });
});

async function employerWithStatus(id, expected) {
  const e = await one('select user_id, status from employers where user_id = $1', [id]);
  if (!e) throw new ApiError(404, 'Not found.');
  if (e.status !== expected) throw new ApiError(400, `This employer is ${e.status}, so that action is not possible.`);
  return e;
}

router.post('/employers/:id/approve', async (req, res) => {
  const id = uuidParam(req);
  await employerWithStatus(id, 'pending');
  await tx(async (query) => {
    await query("update employers set status = 'approved', status_reason = null where user_id = $1", [id]);
    await logAdminAction(query, req.user.id, 'approve_employer', 'employer', id);
  });
  res.json({ ok: true });
});

router.post('/employers/:id/reject', async (req, res) => {
  const id = uuidParam(req);
  const why = reason(req.body);
  await employerWithStatus(id, 'pending');
  await tx(async (query) => {
    await query("update employers set status = 'rejected', status_reason = $2 where user_id = $1", [id, why]);
    await logAdminAction(query, req.user.id, 'reject_employer', 'employer', id, why);
  });
  res.json({ ok: true });
});

// REQ-F2-8: every listing not already Removed becomes Removed ("Employer suspended");
// open reports on those listings are closed (REQ-F8-5).
export async function suspendEmployer(query, adminId, employerId, why) {
  await query("update employers set status = 'suspended', status_reason = $2 where user_id = $1", [employerId, why]);
  await query(
    `update reports set status = 'resolved_suspended', resolved_by = $2, resolved_at = now()
      where status = 'open' and listing_id in (select id from listings where employer_id = $1)`,
    [employerId, adminId],
  );
  await query(
    `update listings set status = 'removed', status_reason = 'Employer suspended', removed_at = now()
      where employer_id = $1 and status <> 'removed'`,
    [employerId],
  );
  // Sessions keep working, but every request re-reads the status, so the suspension applies from the next request.
  await logAdminAction(query, adminId, 'suspend_employer', 'employer', employerId, why);
}

router.post('/employers/:id/suspend', async (req, res) => {
  const id = uuidParam(req);
  const why = reason(req.body);
  await employerWithStatus(id, 'approved');
  await tx((query) => suspendEmployer(query, req.user.id, id, why));
  res.json({ ok: true });
});

router.post('/employers/:id/reinstate', async (req, res) => {
  const id = uuidParam(req);
  await employerWithStatus(id, 'suspended');
  const why = text(req.body, 'reason', 'a reason', { max: 500, required: false }) || null;
  await tx(async (query) => {
    await query("update employers set status = 'approved', status_reason = null where user_id = $1", [id]);
    await logAdminAction(query, req.user.id, 'lift_suspension', 'employer', id, why);
  });
  res.json({ ok: true });
});

// ---------- Listings (REQ-F2-3, F2-4, F8-7) ----------

function shapeAdminListing(r, skills) {
  return {
    id: r.id,
    title: r.title,
    description: r.description,
    weeklyHours: r.weekly_hours,
    level: r.experience_level,
    deadline: r.deadline,
    status: effectiveListingStatus(r),
    reason: r.status_reason,
    submittedAt: r.submitted_at,
    approvedAt: r.approved_at,
    skills: skills[r.id] || [],
    employer: { id: r.employer_id, name: r.org_name, website: r.website, status: r.employer_status },
    openReports: r.open_reports ?? 0,
  };
}

const LISTING_SELECT = `select l.*, e.org_name, e.website, e.status as employer_status,
  (select count(*)::int from reports r where r.listing_id = l.id and r.status = 'open') as open_reports
  from listings l join employers e on e.user_id = l.employer_id`;

router.get('/listings/queue', async (req, res) => {
  const rows = await q(
    `${LISTING_SELECT} where l.status = 'pending' and e.status = 'approved' and l.deadline >= $1
      order by l.submitted_at asc`,
    [pktToday()],
  );
  const skills = await skillsFor(rows.map((r) => r.id));
  res.json({ listings: rows.map((r) => shapeAdminListing(r, skills)) });
});

router.get('/listings', async (req, res) => {
  const rows = await q(`${LISTING_SELECT} where l.status <> 'removed' order by l.created_at desc limit 500`);
  const skills = await skillsFor(rows.map((r) => r.id));
  res.json({ listings: rows.map((r) => shapeAdminListing(r, skills)) });
});

async function pendingListing(id) {
  const l = await one(
    `select l.*, e.status as employer_status from listings l join employers e on e.user_id = l.employer_id where l.id = $1`,
    [id],
  );
  if (!l) throw new ApiError(404, 'Not found.');
  if (effectiveListingStatus(l) !== 'pending') {
    throw new ApiError(400, effectiveListingStatus(l) === 'closed' && l.status === 'pending'
      ? 'This listing is past its deadline and cannot be approved.'
      : 'This listing is not waiting for review.');
  }
  return l;
}

router.post('/listings/:id/approve', async (req, res) => {
  const id = uuidParam(req);
  const l = await pendingListing(id);
  if (l.employer_status !== 'approved') throw new ApiError(400, 'The employer of this listing is not approved.');
  await tx(async (query) => {
    await query("update listings set status = 'approved', status_reason = null, approved_at = now() where id = $1", [id]);
    await logAdminAction(query, req.user.id, 'approve_listing', 'listing', id);
  });
  res.json({ ok: true });
});

router.post('/listings/:id/reject', async (req, res) => {
  const id = uuidParam(req);
  const why = reason(req.body);
  await pendingListing(id);
  await tx(async (query) => {
    await query("update listings set status = 'rejected', status_reason = $2 where id = $1", [id, why]);
    await logAdminAction(query, req.user.id, 'reject_listing', 'listing', id, why);
  });
  res.json({ ok: true });
});

// REQ-F8-5, F8-7: remove any listing (except one already removed) with a reason; closes its open reports.
router.post('/listings/:id/remove', async (req, res) => {
  const id = uuidParam(req);
  const why = reason(req.body);
  const l = await one('select status from listings where id = $1', [id]);
  if (!l) throw new ApiError(404, 'Not found.');
  if (l.status === 'removed') throw new ApiError(400, 'This listing is already removed.');
  await tx(async (query) => {
    await query("update listings set status = 'removed', status_reason = $2, removed_at = now() where id = $1", [id, why]);
    await query(
      `update reports set status = 'resolved_removed', resolved_by = $2, resolved_at = now()
        where listing_id = $1 and status = 'open'`,
      [id, req.user.id],
    );
    await logAdminAction(query, req.user.id, 'remove_listing', 'listing', id, why);
  });
  res.json({ ok: true });
});

// ---------- Reports (REQ-F8-4, F8-5, F8-10) ----------

router.get('/reports', async (req, res) => {
  const rows = await q(
    `select r.id, r.reason, r.comment, r.created_at, r.listing_id, l.title, l.status as listing_status,
            l.deadline, e.user_id as employer_id, e.org_name, e.status as employer_status,
            coalesce(u.full_name, 'Deleted user') as reporter_name,
            (select count(*)::int from reports r2 where r2.listing_id = r.listing_id and r2.status = 'open') as open_count
       from reports r
       join listings l on l.id = r.listing_id
       join employers e on e.user_id = l.employer_id
       left join users u on u.id = r.reporter_id
      where r.status = 'open'
      order by r.created_at asc`,
  );
  res.json({
    reports: rows.map((r) => ({
      id: r.id,
      reason: r.reason,
      comment: r.comment,
      createdAt: r.created_at,
      reporterName: r.reporter_name,
      openReportsForListing: r.open_count,
      listing: { id: r.listing_id, title: r.title, status: effectiveListingStatus({ status: r.listing_status, deadline: r.deadline }) },
      employer: { id: r.employer_id, name: r.org_name, status: r.employer_status },
    })),
  });
});

router.post('/reports/:id/dismiss', async (req, res) => {
  const id = uuidParam(req);
  const why = text(req.body, 'reason', 'a reason', { max: 500, required: false }) || null;
  const r = await one("select id from reports where id = $1 and status = 'open'", [id]);
  if (!r) throw new ApiError(404, 'Not found.');
  await tx(async (query) => {
    await query("update reports set status = 'dismissed', resolved_by = $2, resolved_at = now() where id = $1", [id, req.user.id]);
    await logAdminAction(query, req.user.id, 'dismiss_report', 'report', id, why);
  });
  res.json({ ok: true });
});

// ---------- Mentors (REQ-F10-1, F10-6) ----------

function validMentor(body) {
  const name = text(body, 'name', 'the name', { min: 2, max: 100 });
  const deptBatch = text(body, 'deptBatch', 'the department or batch', { min: 2, max: 100 });
  const roleTitle = text(body, 'roleTitle', 'the current role', { min: 2, max: 100 });
  const areas = text(body, 'areas', 'the areas of help', { min: 2, max: 300 });
  const email = normalizeEmail(body?.email);
  if (!isEmail(email)) throw new ApiError(400, 'Please enter a valid email address.', 'email');
  const agreedOn = body?.agreedOn;
  if (!isDateString(agreedOn) || agreedOn > pktToday()) {
    throw new ApiError(400, 'Please enter the date the mentor agreed by email (today or earlier).', 'agreedOn');
  }
  return { name, deptBatch, roleTitle, areas, email, agreedOn };
}

router.get('/mentors', async (req, res) => {
  const rows = await q('select * from mentors order by name');
  res.json({
    mentors: rows.map((m) => ({
      id: m.id, name: m.name, deptBatch: m.dept_batch, roleTitle: m.role_title, areas: m.areas,
      email: m.email, agreedOn: m.agreed_on, visible: m.visible,
    })),
  });
});

router.post('/mentors', async (req, res) => {
  const m = validMentor(req.body);
  const [row] = await q(
    `insert into mentors (name, dept_batch, role_title, areas, email, agreed_on)
     values ($1, $2, $3, $4, $5, $6) returning id`,
    [m.name, m.deptBatch, m.roleTitle, m.areas, m.email, m.agreedOn],
  );
  res.status(201).json({ id: row.id });
});

router.put('/mentors/:id', async (req, res) => {
  const id = uuidParam(req);
  const m = validMentor(req.body);
  const rows = await q(
    `update mentors set name = $1, dept_batch = $2, role_title = $3, areas = $4, email = $5, agreed_on = $6
      where id = $7 returning id`,
    [m.name, m.deptBatch, m.roleTitle, m.areas, m.email, m.agreedOn, id],
  );
  if (!rows.length) throw new ApiError(404, 'Not found.');
  res.json({ ok: true });
});

router.post('/mentors/:id/visibility', async (req, res) => {
  const id = uuidParam(req);
  const rows = await q('update mentors set visible = $1 where id = $2 returning id', [req.body?.visible === true, id]);
  if (!rows.length) throw new ApiError(404, 'Not found.');
  res.json({ ok: true });
});

router.delete('/mentors/:id', async (req, res) => {
  const id = uuidParam(req);
  // Deletes the entry, the email and the requests sent to the mentor (cascade).
  const rows = await q('delete from mentors where id = $1 returning id', [id]);
  if (!rows.length) throw new ApiError(404, 'Not found.');
  res.json({ ok: true });
});

// Session requests: there is no email service, so the team forwards each one to the mentor by hand.
router.get('/mentor-requests', async (req, res) => {
  const rows = await q(
    `select r.id, r.topic, r.message, r.created_at, r.forwarded_at, m.name as mentor_name, m.email as mentor_email,
            u.full_name as student_name, u.email as student_email
       from session_requests r join mentors m on m.id = r.mentor_id join users u on u.id = r.student_id
      order by (r.forwarded_at is not null), r.created_at asc`,
  );
  res.json({
    requests: rows.map((r) => ({
      id: r.id, topic: r.topic, message: r.message, createdAt: r.created_at, forwardedAt: r.forwarded_at,
      mentorName: r.mentor_name, mentorEmail: r.mentor_email, studentName: r.student_name, studentEmail: r.student_email,
    })),
  });
});

router.post('/mentor-requests/:id/forwarded', async (req, res) => {
  const id = uuidParam(req);
  const rows = await q('update session_requests set forwarded_at = now() where id = $1 and forwarded_at is null returning id', [id]);
  if (!rows.length) throw new ApiError(404, 'Not found.');
  res.json({ ok: true });
});

// ---------- Discussion moderation (REQ-F11-4) ----------

router.get('/post-reports', async (req, res) => {
  const rows = await q(
    `select pr.id, pr.reason, pr.created_at, p.id as post_id, p.parent_id, p.title, p.body,
            coalesce(par.title, p.title) as thread_title, coalesce(p.parent_id, p.id) as thread_id,
            a.full_name as author_name, coalesce(u.full_name, 'Deleted user') as reporter_name
       from post_reports pr
       join posts p on p.id = pr.post_id
       left join posts par on par.id = p.parent_id
       join users a on a.id = p.author_id
       left join users u on u.id = pr.reporter_id
      where pr.status = 'open'
      order by pr.created_at asc`,
  );
  res.json({
    reports: rows.map((r) => ({
      id: r.id, reason: r.reason, createdAt: r.created_at, postId: r.post_id, isReply: Boolean(r.parent_id),
      threadId: r.thread_id, threadTitle: r.thread_title, body: r.body, authorName: r.author_name, reporterName: r.reporter_name,
    })),
  });
});

router.post('/post-reports/:id/remove', async (req, res) => {
  const id = uuidParam(req);
  const r = await one("select post_id from post_reports where id = $1 and status = 'open'", [id]);
  if (!r) throw new ApiError(404, 'Not found.');
  await tx(async (query) => {
    await query("update posts set status = 'removed' where id = $1", [r.post_id]);
    await query(
      "update post_reports set status = 'removed', resolved_by = $2, resolved_at = now() where post_id = $1 and status = 'open'",
      [r.post_id, req.user.id],
    );
    await logAdminAction(query, req.user.id, 'remove_post', 'post', r.post_id, 'Reported discussion item removed');
  });
  res.json({ ok: true });
});

router.post('/post-reports/:id/dismiss', async (req, res) => {
  const id = uuidParam(req);
  const rows = await q(
    "update post_reports set status = 'dismissed', resolved_by = $2, resolved_at = now() where id = $1 and status = 'open' returning id",
    [id, req.user.id],
  );
  if (!rows.length) throw new ApiError(404, 'Not found.');
  await logAdminAction(q, req.user.id, 'dismiss_post_report', 'post_report', id);
  res.json({ ok: true });
});

// ---------- Action log (REQ-F2-9, F8-9, SEC-10) ----------

router.get('/actions', async (req, res) => {
  const rows = await q(
    `select a.id, a.action, a.target_type, a.target_id, a.reason, a.created_at, u.full_name as admin_name
       from admin_actions a left join users u on u.id = a.admin_id
      order by a.created_at desc limit 200`,
  );
  res.json({
    actions: rows.map((r) => ({
      id: r.id, action: r.action, targetType: r.target_type, targetId: r.target_id, reason: r.reason,
      createdAt: r.created_at, adminName: r.admin_name || 'Administrator',
    })),
  });
});

// ---------- Password reset links (replaces the reset email, REQ-F1-16 adapted) ----------

router.post('/reset-link', async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  if (!isEmail(email)) throw new ApiError(400, 'Please enter a valid email address.', 'email');
  const user = await one('select id from users where email = $1', [email]);
  if (!user) throw new ApiError(404, 'No account uses that email address.', 'email');
  await enforceLimit('reset_email', email, 3, HOUR, 'reset links an hour for this address');
  const token = randomToken();
  await tx(async (query) => {
    // A new link cancels all older ones.
    await query('update reset_tokens set used_at = now() where user_id = $1 and used_at is null', [user.id]);
    await query(
      "insert into reset_tokens (user_id, token_hash, expires_at) values ($1, $2, now() + interval '30 minutes')",
      [user.id, sha256(token)],
    );
    await logAdminAction(query, req.user.id, 'issue_reset_link', 'user', user.id);
  });
  res.json({ path: `/reset-password?token=${encodeURIComponent(token)}`, expiresInMinutes: 30 });
});

export default router;
