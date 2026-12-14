// The daily job (REQ-F9-2, adapted): started once a day by GitHub Actions with a secret key.
// There is no email service in this release, so parts (a) reminders and (b) queued emails
// are not sent. It still (c) saves Closed for listings past their deadline and
// (d) deletes data past its keeping period (REQ-F7-10). It is safe to run more than once a day.
import crypto from 'node:crypto';
import { q, tx } from './db.js';
import { deleteCvs } from './storage.js';
import { ApiError, pktToday } from './util.js';

export function checkJobKey(req) {
  const expected = process.env.DAILY_JOB_KEY || '';
  const given = String(req.get('x-job-key') || '');
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (expected.length < 16 || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw new ApiError(401, 'Not authorized.');
  }
}

export async function runDailyJob() {
  const today = pktToday();
  const closed = await q(
    `update listings
        set status = 'closed',
            closed_at = ((deadline + 1)::timestamp - interval '5 hours') at time zone 'UTC'
      where status in ('pending', 'approved', 'rejected') and deadline < $1
      returning id`,
    [today],
  );

  // CV files go 180 days after the listing closes, is removed or is deleted.
  const old = await q(
    `select a.id, a.cv_path from applications a left join listings l on l.id = a.listing_id
      where a.cv_path is not null and (
            (a.listing_id is null and a.listing_gone_at < now() - interval '180 days')
         or (l.status = 'closed' and l.closed_at < now() - interval '180 days')
         or (l.status = 'removed' and l.removed_at < now() - interval '180 days'))`,
  );
  if (old.length) {
    await deleteCvs(old.map((r) => r.cv_path));
    await q('update applications set cv_path = null where id = any($1::uuid[])', [old.map((r) => r.id)]);
  }

  const cleanup = await tx(async (query) => {
    const sessions = await query(
      `delete from sessions where expires_at < now()
          or last_active_at < now() - interval '2 hours' returning id_hash`,
    );
    const tokens = await query(
      "delete from reset_tokens where expires_at < now() - interval '1 day' returning id",
    );
    const events = await query("delete from rate_events where created_at < now() - interval '2 days' returning id");
    return { sessions: sessions.length, tokens: tokens.length, events: events.length };
  });

  return { date: today, listingsClosed: closed.length, cvsDeleted: old.length, ...cleanup };
}
