import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Button } from '../../components/ui/button';
import { Checkbox } from '../../components/ui/checkbox';
import { Label } from '../../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { FieldError, PageHeader, PageSpinner, SafetyNote } from '../../components/common';
import { PrivacyNoticeText } from '../../components/PrivacyNoticeText';
import { homeFor, useAuth, User } from '../../contexts/AuthContext';
import { post, toFieldErrors } from '../../lib/api';

export function PrivacyPage() {
  return (
    <div>
      <PageHeader title="Privacy notice" subtitle="What Hirely collects, why, who sees it and how long it is kept." />
      <div className="container mx-auto max-w-3xl px-4 py-8">
        <Card>
          <CardContent className="pt-6">
            <PrivacyNoticeText />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// REQ-F7-11: accept a new version of the privacy notice before carrying on.
export function PrivacyAccept() {
  const { user, loading, setUser } = useAuth();
  const navigate = useNavigate();
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState('');
  if (loading) return <PageSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (!user.needsPrivacy) return <Navigate to={homeFor(user)} replace />;

  const accept = async () => {
    if (!checked) {
      setError('Please tick the box to accept the privacy notice.');
      return;
    }
    try {
      const { user: updated } = await post<{ user: User }>('/api/auth/privacy/accept', { consent: true });
      setUser(updated);
      toast.success('Thank you. You can carry on.');
      navigate(homeFor(updated), { replace: true });
    } catch (err) {
      setError(Object.values(toFieldErrors(err))[0]);
    }
  };

  return (
    <div className="container mx-auto max-w-3xl px-4 py-10">
      <Card>
        <CardHeader>
          <CardTitle>The privacy notice has changed</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">Please read the new version and accept it to carry on using Hirely.</p>
          <PrivacyNoticeText compact />
          <div className="flex items-start gap-2">
            <Checkbox id="accept" checked={checked} onCheckedChange={(v) => setChecked(v === true)} className="mt-0.5" />
            <Label htmlFor="accept" className="text-sm font-normal">I have read the privacy notice and I agree to it.</Label>
          </div>
          <FieldError message={error} />
          <Button onClick={accept}>Accept and continue</Button>
        </CardContent>
      </Card>
    </div>
  );
}

// Help page (Section 2.6, UI-2): linked from every screen.
export function HelpPage() {
  const { teamEmail } = useAuth();
  const sections: { title: string; body: React.ReactNode }[] = [
    {
      title: 'Signing up',
      body: (
        <>
          <p>
            Students sign up with a GIKI email address ending in <strong>@giki.edu.pk</strong>, choose a password of 8 to 64
            characters, read the privacy notice and tick the consent box. The account works straight away.
          </p>
          <p>
            Employers register with their organization details, a contact person, a short description and a website or
            public profile link that starts with https://. An administrator checks every employer before it can post
            listings, and the Account status page shows whether you are Pending verification, Approved, Rejected or
            Suspended, with the reason. A rejected employer can correct the details and send them in once more.
          </p>
        </>
      ),
    },
    {
      title: 'Searching for work',
      body: (
        <p>
          The Find work page shows only verified, open listings, newest first. Type a keyword to search titles,
          descriptions and skills, and filter by skill, weekly hours and experience level. You can also sort by the
          earliest deadline. If nothing matches, use Clear filters.
        </p>
      ),
    },
    {
      title: 'Applying',
      body: (
        <p>
          Open a listing and click Apply. Upload your CV as a PDF file smaller than 2 MB and, if you like, add a note
          of up to 500 characters. You can apply to each listing once, and an application cannot be withdrawn or
          changed afterwards.
        </p>
      ),
    },
    {
      title: 'The application tracker',
      body: (
        <p>
          My applications lists every application with its status (Submitted, Under review, Shortlisted, Accepted or
          Rejected), the deadline and your follow-up date. The follow-up date starts 7 days after you apply, and you
          can move it to any date up to 90 days after applying. Applications whose follow-up date or deadline has
          passed are highlighted. Refresh the page to see a new status.
        </p>
      ),
    },
    {
      title: 'Shared contact details',
      body: (
        <p>
          When an employer shortlists or accepts you, you see the employer's contact email in your tracker and the
          employer sees your GIKI email. From then on you talk outside Hirely. Before that, neither side sees the
          other's email.
        </p>
      ),
    },
    {
      title: 'Reporting',
      body: (
        <p>
          Use the Report button on a listing page or on an application in your tracker if something looks wrong, such
          as a request for money. Pick a reason and add a comment if you like. The administrator reviews every report
          and can remove the listing or suspend the employer. The employer never sees who reported it.
        </p>
      ),
    },
    {
      title: 'Mentors and discussions',
      body: (
        <p>
          The Mentors page lists senior students and alumni who agreed to help. Send a request with a topic and a
          message; the Hirely team passes it on, and the mentor replies to your GIKI email. Each mentor takes at most 3
          requests a week, and you can ask the same mentor once a week. The Discussions page is for students to ask
          questions and share experience.
        </p>
      ),
    },
    {
      title: 'Forgotten password',
      body: (
        <p>
          Write to <a className="text-primary hover:underline" href={`mailto:${teamEmail}`}>{teamEmail}</a> from the
          email address of your account. The team sends you a one-time reset link that works for 30 minutes.
        </p>
      ),
    },
    {
      title: 'Deleting your account',
      body: (
        <p>
          Open Settings, choose Delete my account, type your password and confirm. Your account and its data leave the
          live system at once. For a student this includes applications, CVs, mentor requests and discussion posts.
        </p>
      ),
    },
  ];

  return (
    <div>
      <PageHeader title="Help" subtitle="How Hirely works, and how to stay safe." />
      <div className="container mx-auto grid max-w-5xl gap-6 px-4 py-8 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {sections.map((s) => (
            <Card key={s.title}>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">{s.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-muted-foreground">{s.body}</CardContent>
            </Card>
          ))}
        </div>
        <div className="space-y-4">
          <SafetyNote />
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Contact the team</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>
                Questions, a disagreement about a removed listing or a password reset:{' '}
                <a className="text-primary hover:underline" href={`mailto:${teamEmail}`}>{teamEmail}</a>
              </p>
              <p>
                Read the <Link className="text-primary hover:underline" to="/privacy">privacy notice</Link>.
              </p>
              <p>Hirely is a course project by Group 6 (CS-325, GIKI) and is not an official GIKI service.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export function NotFound() {
  const { user } = useAuth();
  return (
    <div className="container mx-auto px-4 py-20 text-center">
      <h1 className="mb-2 text-3xl font-semibold">Page not found</h1>
      <p className="mb-6 text-muted-foreground">The page you asked for does not exist or is not available.</p>
      <Button asChild>
        <Link to={homeFor(user)}>Go to your home page</Link>
      </Button>
    </div>
  );
}
