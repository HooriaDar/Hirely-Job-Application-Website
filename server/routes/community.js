// F10 Mentor directory (student side) and F11 Community discussions.
import { Router } from 'express';
import { q, one } from '../db.js';
import { requireRole } from '../auth.js';
import { ApiError, DAY, POST_REPORT_REASONS, enforceLimit, isUuid, text } from '../util.js';

const router = Router();

// ---------- Mentors ----------

router.get('/mentors', requireRole('student'), async (req, res) => {
  const rows = await q('select id, name, dept_batch, role_title, areas from mentors where visible order by name');
  // REQ-F10-2: never the email address.
  res.json({
    mentors: rows.map((m) => ({ id: m.id, name: m.name, deptBatch: m.dept_batch, roleTitle: m.role_title, areas: m.areas })),
  });
});

// Monday 00:00 PKT of the current week, as a UTC timestamp (REQ-F10-5).
const WEEK_START = `(date_trunc('week', (now() at time zone 'UTC') + interval '5 hours') - interval '5 hours') at time zone 'UTC'`;

router.post('/mentors/:id/request', requireRole('student'), async (req, res) => {
  if (!isUuid(req.params.id)) throw new ApiError(404, 'Not found.');
  const mentor = await one('select id from mentors where id = $1 and visible', [req.params.id]);
  if (!mentor) throw new ApiError(404, 'Not found.');
  const topic = text(req.body, 'topic', 'a topic', { min: 5, max: 100 });
  const message = text(req.body, 'message', 'a message', { min: 10, max: 500 });
  const full = new ApiError(429, "This mentor's requests are full for this week. Please try again next week or ask another mentor.");
  const week = await one(
    `select count(*)::int as total,
            count(*) filter (where student_id = $2)::int as mine
       from session_requests where mentor_id = $1 and created_at >= ${WEEK_START}`,
    [mentor.id, req.user.id],
  );
  if (week.total >= 3 || week.mine >= 1) throw full;
  await enforceLimit('mentor_request', req.user.id, 5, DAY, 'mentor session requests a day');
  await q('insert into session_requests (mentor_id, student_id, topic, message) values ($1, $2, $3, $4)', [
    mentor.id, req.user.id, topic, message,
  ]);
  res.status(201).json({ ok: true });
});

// ---------- Discussions ----------

const REMOVED_TEXT = 'This post was removed by the administrator';

function shapePost(p, userId) {
  const removed = p.status === 'removed';
  return {
    id: p.id,
    title: p.title,
    body: removed ? REMOVED_TEXT : p.body,
    removed,
    authorName: p.author_name,
    createdAt: p.created_at,
    replyCount: p.reply_count ?? undefined,
    mine: p.author_id === userId,
    reported: Boolean(p.reported),
  };
}

const POST_FIELDS = (userParam) => `p.id, p.title, p.body, p.status, p.created_at, p.author_id, u.full_name as author_name,
  exists (select 1 from post_reports pr where pr.post_id = p.id and pr.reporter_id = ${userParam}) as reported`;

router.get('/posts', requireRole('student', 'admin'), async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const total = (await one('select count(*)::int as n from posts where parent_id is null')).n;
  const rows = await q(
    `select ${POST_FIELDS('$1')},
            (select count(*)::int from posts r where r.parent_id = p.id) as reply_count
       from posts p join users u on u.id = p.author_id
      where p.parent_id is null
      order by p.created_at desc limit 20 offset ${(page - 1) * 20}`,
    [req.user.id],
  );
  res.json({ total, page, pages: Math.max(1, Math.ceil(total / 20)), posts: rows.map((p) => shapePost(p, req.user.id)) });
});

router.get('/posts/:id', requireRole('student', 'admin'), async (req, res) => {
  if (!isUuid(req.params.id)) throw new ApiError(404, 'Not found.');
  const post = await one(
    `select ${POST_FIELDS('$2')} from posts p join users u on u.id = p.author_id where p.id = $1 and p.parent_id is null`,
    [req.params.id, req.user.id],
  );
  if (!post) throw new ApiError(404, 'Not found.');
  const replies = await q(
    `select ${POST_FIELDS('$2')} from posts p join users u on u.id = p.author_id
      where p.parent_id = $1 order by p.created_at asc`,
    [post.id, req.user.id],
  );
  res.json({ post: shapePost(post, req.user.id), replies: replies.map((r) => shapePost(r, req.user.id)) });
});

router.post('/posts', requireRole('student'), async (req, res) => {
  const title = text(req.body, 'title', 'a title', { min: 5, max: 100 });
  const body = text(req.body, 'body', 'your question or post', { min: 10, max: 2000 });
  await enforceLimit('post', req.user.id, 10, DAY, 'posts and replies a day');
  const [row] = await q('insert into posts (author_id, title, body) values ($1, $2, $3) returning id', [req.user.id, title, body]);
  res.status(201).json({ id: row.id });
});

router.post('/posts/:id/replies', requireRole('student'), async (req, res) => {
  if (!isUuid(req.params.id)) throw new ApiError(404, 'Not found.');
  const parent = await one("select id from posts where id = $1 and parent_id is null and status = 'visible'", [req.params.id]);
  if (!parent) throw new ApiError(404, 'Not found.');
  const body = text(req.body, 'body', 'a reply', { min: 1, max: 1000 });
  await enforceLimit('post', req.user.id, 10, DAY, 'posts and replies a day');
  const [row] = await q('insert into posts (author_id, parent_id, body) values ($1, $2, $3) returning id', [req.user.id, parent.id, body]);
  res.status(201).json({ id: row.id });
});

// REQ-F11-6: authors delete (never edit) their own posts and replies.
router.delete('/posts/:id', requireRole('student'), async (req, res) => {
  if (!isUuid(req.params.id)) throw new ApiError(404, 'Not found.');
  const rows = await q('delete from posts where id = $1 and author_id = $2 returning id', [req.params.id, req.user.id]);
  if (!rows.length) throw new ApiError(404, 'Not found.');
  res.json({ ok: true });
});

router.post('/posts/:id/report', requireRole('student'), async (req, res) => {
  if (!isUuid(req.params.id)) throw new ApiError(404, 'Not found.');
  const post = await one("select id, author_id from posts where id = $1 and status = 'visible'", [req.params.id]);
  if (!post) throw new ApiError(404, 'Not found.');
  if (post.author_id === req.user.id) throw new ApiError(400, 'You cannot report your own post.');
  const why = req.body?.reason;
  if (!POST_REPORT_REASONS.includes(why)) throw new ApiError(400, 'Please pick a reason for your report.', 'reason');
  const dup = await one('select id from post_reports where post_id = $1 and reporter_id = $2', [post.id, req.user.id]);
  if (dup) throw new ApiError(409, 'You have already reported this.');
  await enforceLimit('report', req.user.id, 10, DAY, 'reports a day');
  await q('insert into post_reports (post_id, reporter_id, reason) values ($1, $2, $3)', [post.id, req.user.id, why]);
  res.status(201).json({ ok: true });
});

export default router;
