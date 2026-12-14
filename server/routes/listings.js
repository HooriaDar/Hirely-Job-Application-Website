// Student side: F4 search and filters, listing detail, F5 applying, F8 reporting a listing.
import crypto from 'node:crypto';
import { Router } from 'express';
import multer from 'multer';
import { q, one, tx } from '../db.js';
import { requireRole } from '../auth.js';
import { deleteCvs, saveCv } from '../storage.js';
import {
  ApiError, DAY, LEVELS, REPORT_REASONS, SKILL_GROUPS, addDays, enforceLimit, isUuid, pktToday, text,
} from '../util.js';

const router = Router();
const MAX_CV = 2097152; // 2 MB = 2,097,152 bytes; a CV must be smaller than this
const CV_RULE = 'Please upload your CV as a PDF file smaller than 2 MB.';
const NOT_AVAILABLE = 'Listing not available.';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_CV - 1, files: 1, fields: 5 },
});

// Open listing (REQ-F2-5): listing Approved, employer Approved, deadline not yet passed (PKT).
const OPEN = `l.status = 'approved' and e.status = 'approved' and l.deadline >= $1`;

export async function skillsFor(listingIds) {
  if (!listingIds.length) return {};
  const rows = await q(
    `select ls.listing_id, s.id, s.name from listing_skills ls join skills s on s.id = ls.skill_id
      where ls.listing_id = any($1::uuid[]) order by s.name`,
    [listingIds],
  );
  const map = {};
  for (const r of rows) (map[r.listing_id] ||= []).push({ id: r.id, name: r.name });
  return map;
}

router.get('/skills', requireRole('student', 'employer', 'admin'), async (req, res) => {
  const rows = await q('select id, name, grp from skills order by id');
  const groups = Object.keys(SKILL_GROUPS).map((g) => ({ group: g, skills: rows.filter((r) => r.grp === g) }));
  res.json({ groups });
});

router.get('/listings', requireRole('student'), async (req, res) => {
  const today = pktToday();
  const params = [today];
  const where = [OPEN];
  const qs = req.query;

  const keyword = typeof qs.q === 'string' ? qs.q.trim() : '';
  if (keyword) {
    if (keyword.length > 100) throw new ApiError(400, 'The search text can be at most 100 characters.', 'q');
    params.push(`%${keyword.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
    const p = `$${params.length}`;
    where.push(`(l.title ilike ${p} or l.description ilike ${p} or exists (
      select 1 from listing_skills ls2 join skills s2 on s2.id = ls2.skill_id
       where ls2.listing_id = l.id and s2.name ilike ${p}))`);
  }

  const skillIds = String(qs.skills || '').split(',').map(Number).filter((n) => Number.isInteger(n) && n > 0);
  if (skillIds.length) {
    params.push(skillIds);
    where.push(`exists (select 1 from listing_skills ls3 where ls3.listing_id = l.id and ls3.skill_id = any($${params.length}::int[]))`);
  }

  const minH = qs.minHours === undefined || qs.minHours === '' ? null : Number(qs.minHours);
  const maxH = qs.maxHours === undefined || qs.maxHours === '' ? null : Number(qs.maxHours);
  for (const [v, field] of [[minH, 'minHours'], [maxH, 'maxHours']]) {
    if (v !== null && (!Number.isInteger(v) || v < 1 || v > 40)) {
      throw new ApiError(400, 'Weekly hours must be whole numbers from 1 to 40.', field);
    }
  }
  if (minH !== null && maxH !== null && minH > maxH) {
    throw new ApiError(400, 'The minimum hours cannot be more than the maximum.', 'minHours');
  }
  if (minH !== null) { params.push(minH); where.push(`l.weekly_hours >= $${params.length}`); }
  if (maxH !== null) { params.push(maxH); where.push(`l.weekly_hours <= $${params.length}`); }

  const levels = String(qs.levels || '').split(',').filter((l) => LEVELS.includes(l));
  if (levels.length) { params.push(levels); where.push(`l.experience_level = any($${params.length}::text[])`); }

  const order = qs.sort === 'deadline' ? 'l.deadline asc, l.approved_at desc' : 'l.approved_at desc';
  const page = Math.max(1, Number.parseInt(qs.page, 10) || 1);
  const pageSize = 20;

  const base = `from listings l join employers e on e.user_id = l.employer_id where ${where.join(' and ')}`;
  const total = (await one(`select count(*)::int as n ${base}`, params)).n;
  const rows = await q(
    `select l.id, l.title, l.weekly_hours, l.experience_level, l.deadline, l.approved_at, e.org_name ${base}
      order by ${order} limit ${pageSize} offset ${(page - 1) * pageSize}`,
    params,
  );
  const skills = await skillsFor(rows.map((r) => r.id));
  res.json({
    total,
    page,
    pageSize,
    pages: Math.max(1, Math.ceil(total / pageSize)),
    listings: rows.map((r) => ({
      id: r.id,
      title: r.title,
      employerName: r.org_name,
      weeklyHours: r.weekly_hours,
      level: r.experience_level,
      deadline: r.deadline,
      approvedAt: r.approved_at,
      skills: skills[r.id] || [],
      verified: true,
    })),
  });
});

async function openListing(id) {
  if (!isUuid(id)) return null;
  return one(
    `select l.*, e.org_name, e.description as employer_description, e.website
       from listings l join employers e on e.user_id = l.employer_id
      where l.id = $2 and ${OPEN}`,
    [pktToday(), id],
  );
}

router.get('/listings/:id', requireRole('student'), async (req, res) => {
  const l = await openListing(req.params.id);
  if (!l) throw new ApiError(404, NOT_AVAILABLE);
  const applied = await one('select id from applications where student_id = $1 and listing_id = $2', [req.user.id, l.id]);
  const reported = await one('select id from reports where reporter_id = $1 and listing_id = $2', [req.user.id, l.id]);
  const skills = await skillsFor([l.id]);
  res.json({
    listing: {
      id: l.id,
      title: l.title,
      description: l.description,
      weeklyHours: l.weekly_hours,
      level: l.experience_level,
      deadline: l.deadline,
      approvedAt: l.approved_at,
      skills: skills[l.id] || [],
      verified: true,
      employer: { name: l.org_name, description: l.employer_description, website: l.website },
    },
    applicationId: applied?.id || null,
    reported: Boolean(reported),
  });
});

function runUpload(req, res) {
  return new Promise((resolve, reject) => {
    upload.single('cv')(req, res, (err) => {
      if (!err) return resolve();
      if (err instanceof multer.MulterError) {
        return reject(new ApiError(400, err.code === 'LIMIT_FILE_SIZE' ? CV_RULE : 'Please send exactly one CV file.', 'cv'));
      }
      reject(err);
    });
  });
}

router.post('/listings/:id/apply', requireRole('student'), async (req, res) => {
  await runUpload(req, res);
  // REQ-F5-8 order: listing open, one application per listing, then the file.
  const l = await openListing(req.params.id);
  if (!l) throw new ApiError(409, 'This listing is no longer accepting applications.');
  const existing = await one('select id from applications where student_id = $1 and listing_id = $2', [req.user.id, l.id]);
  if (existing) {
    throw new ApiError(409, 'You have already applied to this listing.', undefined, 'ALREADY_APPLIED');
  }
  const file = req.file;
  // REQ-F5-3: check the content itself, never the name or the browser's type.
  if (!file || file.size === 0 || file.size >= MAX_CV || file.buffer.subarray(0, 5).toString('latin1') !== '%PDF-') {
    throw new ApiError(400, CV_RULE, 'cv');
  }
  const note = text(req.body, 'note', 'a note', { max: 500, required: false });
  await enforceLimit('apply', req.user.id, 20, DAY, 'applications a day');

  const cvName = `${crypto.randomUUID()}.pdf`;
  const today = pktToday();
  try {
    await saveCv(cvName, file.buffer);
  } catch (err) {
    console.error('CV upload failed:', err.message);
    throw new ApiError(502, 'Your CV could not be uploaded. Nothing was saved. Please try again.');
  }
  try {
    const app = await tx(async (query) => {
      const [row] = await query(
        `insert into applications (student_id, listing_id, listing_title, employer_name, cv_path, note, follow_up_date)
         values ($1, $2, $3, $4, $5, $6, $7) returning id`,
        [req.user.id, l.id, l.title, l.org_name, cvName, note || null, addDays(today, 7)],
      );
      return row;
    });
    res.status(201).json({ applicationId: app.id, listingTitle: l.title, employerName: l.org_name });
  } catch (err) {
    await deleteCvs([cvName]).catch((e) => console.error('Cleanup of CV failed:', e.message));
    if (err.code === '23505') {
      throw new ApiError(409, 'You have already applied to this listing.', undefined, 'ALREADY_APPLIED');
    }
    console.error('Saving application failed:', err.message);
    throw new ApiError(500, 'Your application could not be saved. Nothing was kept. Please try again.');
  }
});

// F8: report from the listing page (open listing) or from a tracker entry (applied, not removed or deleted).
router.post('/listings/:id/report', requireRole('student'), async (req, res) => {
  const id = req.params.id;
  if (!isUuid(id)) throw new ApiError(404, NOT_AVAILABLE);
  const listing = await one('select id, status from listings where id = $1', [id]);
  let allowed = Boolean(await openListing(id));
  if (!allowed && listing && listing.status !== 'removed') {
    allowed = Boolean(await one('select id from applications where student_id = $1 and listing_id = $2', [req.user.id, id]));
  }
  if (!allowed) throw new ApiError(404, NOT_AVAILABLE);

  const reasonText = req.body?.reason;
  if (!REPORT_REASONS.includes(reasonText)) throw new ApiError(400, 'Please pick a reason for your report.', 'reason');
  const comment = text(req.body, 'comment', 'a comment', {
    min: reasonText === 'Other' ? 10 : 0,
    max: 500,
    required: reasonText === 'Other',
  });
  const dup = await one('select id from reports where reporter_id = $1 and listing_id = $2', [req.user.id, id]);
  if (dup) throw new ApiError(409, 'You have already reported this listing.');
  await enforceLimit('report', req.user.id, 10, DAY, 'reports a day');
  try {
    await q('insert into reports (listing_id, reporter_id, reason, comment) values ($1, $2, $3, $4)', [
      id, req.user.id, reasonText, comment || null,
    ]);
  } catch (err) {
    if (err.code === '23505') throw new ApiError(409, 'You have already reported this listing.');
    throw err;
  }
  res.status(201).json({ ok: true });
});

export default router;
