// Dates are shown day, month, year in Pakistan Standard Time (OR-9, OR-12).

const PKT = 'Asia/Karachi';

// 'YYYY-MM-DD' calendar dates (deadlines, follow-up dates) are shown as they are.
export function fmtDate(value?: string | null) {
  if (!value) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', {
      timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric',
    });
  }
  return new Date(value).toLocaleDateString('en-GB', { timeZone: PKT, day: 'numeric', month: 'long', year: 'numeric' });
}

export function fmtDateTime(value?: string | null) {
  if (!value) return '';
  return new Date(value).toLocaleString('en-GB', {
    timeZone: PKT, day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export function pktToday() {
  return new Date(Date.now() + 5 * 3600 * 1000).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export const LEVEL_LABELS: Record<string, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};

export const LEVEL_HELP: Record<string, string> = {
  beginner: 'No earlier paid work needed',
  intermediate: 'Some projects or coursework in the skill',
  advanced: 'Earlier paid or project work in the skill',
};

export const APP_STATUS_LABELS: Record<string, string> = {
  submitted: 'Submitted',
  under_review: 'Under review',
  shortlisted: 'Shortlisted',
  accepted: 'Accepted',
  rejected: 'Rejected',
};

export const LISTING_STATUS_LABELS: Record<string, string> = {
  pending: 'Pending review',
  approved: 'Approved',
  rejected: 'Rejected',
  closed: 'Closed',
  removed: 'Removed',
};

export const EMPLOYER_STATUS_LABELS: Record<string, string> = {
  pending: 'Pending verification',
  approved: 'Approved',
  rejected: 'Rejected',
  suspended: 'Suspended',
};

export const REPORT_REASONS = [
  'Suspected scam',
  'Asked me for money or bank details',
  'Misleading details',
  'Inappropriate content',
  'Other',
];

export const POST_REPORT_REASONS = ['Spam', 'Offensive', 'Scam or asks for money', 'Other'];
