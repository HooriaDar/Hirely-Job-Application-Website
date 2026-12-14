import { useAuth } from '../contexts/AuthContext';

// Text of the privacy notice (SRS Table 9), adjusted for this release, which sends no emails.
export const PRIVACY_VERSION = '1.0';

export function PrivacyNoticeText({ compact = false }: { compact?: boolean }) {
  const { teamEmail } = useAuth();
  const rows: [string, string][] = [
    ['What we collect', 'Your name, your email address and your password, which we only keep as a hash. If you are a student we also keep your applications, CVs, notes, follow-up dates, reports, mentor requests and discussion posts. If you are an employer we keep your organization details, your contact person and your listings.'],
    ['Why', 'We need this to run Hirely: to check employers, to let you apply and follow your applications, and to pass your mentor requests on.'],
    ['Who sees your CV', 'Only you and the employer of the listing you applied to. The employer can see it while they are approved, and for no more than 90 days after the listing closes. The administrator cannot open CVs.'],
    ['Contact details', 'If an employer shortlists or accepts you, they can see your GIKI email and you can see their contact email. If you send a request to a mentor, the Hirely team passes your name, GIKI email, topic and message to the mentor by email.'],
    ['Emails', 'Hirely itself sends no emails in this release. If you forget your password, the Hirely team sends you a one-time reset link from the team email address.'],
    ['How long we keep it', 'A CV is deleted 180 days after its listing closes or is taken down. Backups are kept for 30 days at most.'],
    ['Deleting your data', 'You can delete your account in Settings whenever you like. Your account, applications and CVs leave the live system straight away, and the backups within 30 days.'],
    ['About Hirely', `Hirely is a course project by Group 6 for Software Engineering (CS-325) at GIKI, and it is not an official GIKI service. For questions, write to ${teamEmail}.`],
  ];
  return (
    <div className={compact ? 'max-h-64 overflow-y-auto rounded-md border bg-muted/40 p-3 text-sm' : 'text-sm'}>
      <p className="mb-2 font-semibold">Hirely privacy notice, version {PRIVACY_VERSION}</p>
      <dl className="space-y-2">
        {rows.map(([topic, body]) => (
          <div key={topic}>
            <dt className="font-medium">{topic}</dt>
            <dd className="text-muted-foreground">{body}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
