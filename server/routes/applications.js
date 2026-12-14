// F6 Application tracker, student side.
import { Router } from 'express';
import { q, one } from '../db.js';
import { requireRole } from '../auth.js';
import { signedCvUrl } from '../storage.js';
import { ApiError, addDays, effectiveListingStatus, isDateString, isUuid, pktDateOf, pktToday } from '../util.js';
import { employerCanSee } from './employer.js';

const router = Router();

router.get('/applications', requireRole('student'), async (req, res) => {
  const rows = await q(
    `select a.id, a.listing_id, a.listing_title, a.employer_name, a.note, a.status, a.applied_at,
            a.follow_up_date, a.cv_path, a.listing_gone_at,
            l.status as listing_status, l.deadline, l.closed_at, l.employer_id,
            e.status as employer_status, u.email as employer_email,
            (select r.id from reports r where r.listing_id = a.listing_id and r.reporter_id = a.student_id) as report_id
       from applications a
       left join listings l on l.id = a.listing_id
       left join employers e on e.user_id = l.employer_id
       left join users u on u.id = l.employer_id
      where a.student_id = $1
      order by a.applied_at desc`,
    [req.user.id],
  );
  const today = pktToday();
  res.json({
    today,
    applications: rows.map((r) => {
      let listingNote = null;
      let listingAvailable = true;
      if (!r.listing_id || r.listing_status === 'removed' || r.employer_status === 'suspended') {
        listingNote = 'Listing no longer available';
        listingAvailable = false;
      } else if (effectiveListingStatus({ status: r.listing_status, deadline: r.deadline }) === 'closed') {
        listingNote = 'Listing closed';
      }
      const listing = r.listing_id
        ? { status: r.listing_status, deadline: r.deadline, closed_at: r.closed_at }
        : null;
      // REQ-F6-9: contact details only while Shortlisted/Accepted and the employer can still see it.
      const share = ['shortlisted', 'accepted'].includes(r.status) && listing
        && employerCanSee(listing, r.employer_status);
      return {
        id: r.id,
        listingId: r.listing_id,
        listingTitle: r.listing_title,
        employerName: r.employer_name,
        note: r.note,
        status: r.status,
        appliedAt: r.applied_at,
        appliedDate: pktDateOf(r.applied_at),
        deadline: r.deadline,
        followUpDate: r.follow_up_date,
        maxFollowUpDate: addDays(pktDateOf(r.applied_at), 90),
        listingNote,
        canReport: listingAvailable && !r.report_id,
        reported: Boolean(r.report_id),
        canViewListing: listingAvailable && !listingNote,
        hasCv: Boolean(r.cv_path),
        employerEmail: share ? r.employer_email : null,
      };
    }),
  });
});

// REQ-F6-3: any date from tomorrow (PKT) up to 90 days after the date applied.
router.patch('/applications/:id/follow-up', requireRole('student'), async (req, res) => {
  if (!isUuid(req.params.id)) throw new ApiError(404, 'Not found.');
  const app = await one('select id, applied_at from applications where id = $1 and student_id = $2', [req.params.id, req.user.id]);
  if (!app) throw new ApiError(404, 'Not found.');
  const date = req.body?.date;
  if (!isDateString(date)) throw new ApiError(400, 'Please pick a valid date.', 'date');
  const min = addDays(pktToday(), 1);
  const max = addDays(pktDateOf(app.applied_at), 90);
  if (date < min || date > max) {
    throw new ApiError(400, 'The follow-up date must be between tomorrow and 90 days after you applied.', 'date');
  }
  await q('update applications set follow_up_date = $1 where id = $2', [date, app.id]);
  res.json({ ok: true, followUpDate: date });
});

// REQ-F7-3 (a): the student who uploaded a CV can always open it.
router.get('/applications/:id/cv', requireRole('student'), async (req, res) => {
  if (!isUuid(req.params.id)) throw new ApiError(404, 'Not found.');
  const app = await one('select cv_path from applications where id = $1 and student_id = $2', [req.params.id, req.user.id]);
  if (!app || !app.cv_path) throw new ApiError(404, 'Not found.');
  res.json({ url: await signedCvUrl(app.cv_path) });
});

export default router;
