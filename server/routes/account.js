// Account settings (REQ-F1-14, REQ-F1-17, REQ-F1-19) and account deletion (REQ-F7-7, REQ-F7-8, REQ-F7-12).
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { q, one, tx } from '../db.js';
import { clearSessionCookie, endAllSessions, requireAuth, requireRole } from '../auth.js';
import { deleteCvs } from '../storage.js';
import { ApiError, password, text } from '../util.js';
import { describeUser, hashPassword, validateEmployerDetails } from './auth.js';

const router = Router();

async function checkPassword(userId, given, field) {
  const user = await one('select password_hash from users where id = $1', [userId]);
  const ok = typeof given === 'string' && given.length > 0 && (await bcrypt.compare(given, user.password_hash));
  if (!ok) throw new ApiError(400, 'That password is not correct.', field);
}

// Students change their full name, employers the contact person's name.
router.patch('/name', requireRole('student', 'employer'), async (req, res) => {
  const name = text(req.body, 'name', 'a name', { min: 2, max: 100 });
  await tx(async (query) => {
    await query('update users set full_name = $1 where id = $2', [name, req.user.id]);
    if (req.user.role === 'employer') {
      await query('update employers set contact_person = $1 where user_id = $2', [name, req.user.id]);
    }
  });
  res.json({ user: await describeUser(req.user.id) });
});

router.post('/password', requireAuth, async (req, res) => {
  await checkPassword(req.user.id, req.body?.currentPassword, 'currentPassword');
  const pw = password(req.body, 'newPassword', req.user.role);
  await q('update users set password_hash = $1 where id = $2', [await hashPassword(pw), req.user.id]);
  await endAllSessions(req.user.id); // REQ-F1-14: every session ends
  clearSessionCookie(res);
  res.json({ ok: true });
});

// REQ-F1-17: a Rejected employer may edit the registration details and send them in once more.
router.put('/employer-details', requireRole('employer'), async (req, res) => {
  const emp = await one('select status, resubmitted from employers where user_id = $1', [req.user.id]);
  if (emp.status !== 'rejected' || emp.resubmitted) {
    throw new ApiError(400, emp.status === 'rejected'
      ? 'Your registration was rejected a second time, so it cannot be sent in again.'
      : 'Your organization details can only be changed while your registration is rejected.');
  }
  const d = validateEmployerDetails(req.body);
  await tx(async (query) => {
    await query(
      `update employers set org_name = $1, contact_person = $2, description = $3, website = $4,
              status = 'pending', status_reason = null, resubmitted = true, submitted_at = now()
        where user_id = $5`,
      [d.orgName, d.contactPerson, d.description, d.website, req.user.id],
    );
    await query('update users set full_name = $1 where id = $2', [d.contactPerson, req.user.id]);
  });
  res.json({ user: await describeUser(req.user.id) });
});

router.post('/delete', requireRole('student', 'employer'), async (req, res) => {
  await checkPassword(req.user.id, req.body?.password, 'password');
  if (req.body?.confirm !== true) throw new ApiError(400, 'Please confirm that you want to delete your account.');
  const userId = req.user.id;

  if (req.user.role === 'student') {
    // REQ-F7-7: account, consent records, applications, CVs, session requests, posts and replies go;
    // reports stay with the reporter shown as "Deleted user" (REQ-F7-12, via ON DELETE SET NULL).
    const files = (await q('select cv_path from applications where student_id = $1 and cv_path is not null', [userId]))
      .map((r) => r.cv_path);
    await deleteCvs(files);
    await q('delete from users where id = $1', [userId]);
  } else {
    // REQ-F7-8: the employer and all its listings go. Applications stay in the students'
    // trackers with the copied title and employer name, marked "Listing no longer available".
    await tx(async (query) => {
      await query(
        `update applications set listing_gone_at = now()
          where listing_id in (select id from listings where employer_id = $1)`,
        [userId],
      );
      await query('delete from users where id = $1', [userId]);
    });
  }
  clearSessionCookie(res);
  res.json({ ok: true });
});

export default router;
