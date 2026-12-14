import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Checkbox } from '../../components/ui/checkbox';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { CharCount, FieldError, FormError, PageSpinner, SuccessNote } from '../../components/common';
import { PrivacyNoticeText } from '../../components/PrivacyNoticeText';
import { homeFor, useAuth, User } from '../../contexts/AuthContext';
import { FieldErrors, post, toFieldErrors } from '../../lib/api';

function AuthCard({ title, description, children, wide = false }: {
  title: string; description?: React.ReactNode; children: React.ReactNode; wide?: boolean;
}) {
  return (
    <div className="flex justify-center bg-[radial-gradient(circle_at_top,var(--secondary),var(--background)_55%)] px-4 py-12">
      <Card className={`w-full ${wide ? 'max-w-2xl' : 'max-w-md'}`}>
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    </div>
  );
}

function TextField({ id, label, value, onChange, error, type = 'text', hint, autoComplete, placeholder }: {
  id: string; label: string; value: string; onChange: (v: string) => void; error?: string; type?: string;
  hint?: string; autoComplete?: string; placeholder?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type={type}
        value={value}
        autoComplete={autoComplete}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

function ConsentBox({ id, checked, onChange, error, children }: {
  id: string; checked: boolean; onChange: (v: boolean) => void; error?: string; children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-start gap-2">
        <Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(v === true)} aria-invalid={Boolean(error)} className="mt-0.5" />
        <Label htmlFor={id} className="cursor-pointer text-sm font-normal leading-snug">{children}</Label>
      </div>
      <FieldError message={error} />
    </div>
  );
}

function useRedirectIfLoggedIn() {
  const { user, loading } = useAuth();
  if (loading) return <PageSpinner />;
  if (user) return <Navigate to={homeFor(user)} replace />;
  return null;
}

// ---------- Login (REQ-F1-9) ----------

export function Login() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { setUser } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const redirect = useRedirectIfLoggedIn();
  if (redirect) return redirect;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    if (!email.trim() || !password) {
      setErrors({ _form: 'Please enter your email and password.' });
      return;
    }
    setBusy(true);
    try {
      const { user } = await post<{ user: User }>('/api/auth/login', { email, password });
      setUser(user);
      toast.success(`Welcome back, ${user.fullName}.`);
      const next = params.get('next');
      navigate(next && next.startsWith('/') && !next.startsWith('//') && !user.needsPrivacy ? next : homeFor(user), { replace: true });
    } catch (err) {
      setErrors(toFieldErrors(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthCard title="Log in" description="Log in to your Hirely account">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <FormError message={errors._form} />
        <TextField id="email" label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" />
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link to="/forgot-password" className="text-sm text-primary hover:underline">Forgot password?</Link>
          </div>
          <Input id="password" type="password" value={password} autoComplete="current-password" onChange={(e) => setPassword(e.target.value)} />
        </div>
        <Button type="submit" className="w-full" size="lg" disabled={busy}>Log in</Button>
      </form>
      <div className="mt-6 space-y-1 text-center text-sm text-muted-foreground">
        <p>New student? <Link to="/signup" className="font-medium text-primary hover:underline">Sign up</Link></p>
        <p>Offering work? <Link to="/register-employer" className="font-medium text-primary hover:underline">Register as an employer</Link></p>
      </div>
    </AuthCard>
  );
}

// ---------- Student sign-up (REQ-F1-1, F1-2, F1-7, F1-8) ----------

export function StudentSignup() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [f, setF] = useState({ fullName: '', email: '', password: '', confirm: '' });
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const redirect = useRedirectIfLoggedIn();
  if (redirect) return redirect;
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: FieldErrors = {};
    if (f.password !== f.confirm) errs.confirm = 'The two passwords do not match.';
    if (!consent) errs.consent = 'Please read the privacy notice and tick the box to agree before signing up.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const { user } = await post<{ user: User }>('/api/auth/register/student', {
        fullName: f.fullName, email: f.email, password: f.password, consent,
      });
      setUser(user);
      toast.success('Your account is ready. Welcome to Hirely!');
      navigate(homeFor(user), { replace: true });
    } catch (err) {
      setErrors(toFieldErrors(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthCard wide title="Sign up as a student" description="Hirely is only for GIKI students. Use your @giki.edu.pk email address.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <FormError message={errors._form} />
        <TextField id="fullName" label="Full name" value={f.fullName} onChange={set('fullName')} error={errors.fullName} autoComplete="name" hint="2 to 100 characters" />
        <TextField id="email" label="GIKI email address" type="email" value={f.email} onChange={set('email')} error={errors.email} autoComplete="email" placeholder="u2024xxx@giki.edu.pk" />
        <div className="grid gap-4 md:grid-cols-2">
          <TextField id="password" label="Password" type="password" value={f.password} onChange={set('password')} error={errors.password} autoComplete="new-password" hint="8 to 64 characters" />
          <TextField id="confirm" label="Confirm password" type="password" value={f.confirm} onChange={set('confirm')} error={errors.confirm} autoComplete="new-password" />
        </div>
        <PrivacyNoticeText compact />
        <ConsentBox id="consent" checked={consent} onChange={setConsent} error={errors.consent}>
          I have read the privacy notice and I agree to how Hirely uses my data.
        </ConsentBox>
        <Button type="submit" className="w-full" size="lg" disabled={busy}>Create student account</Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account? <Link to="/login" className="font-medium text-primary hover:underline">Log in</Link>
      </p>
    </AuthCard>
  );
}

// ---------- Employer registration (REQ-F1-3, F1-8, F3-11) ----------

export const EMPLOYER_TERMS = [
  'I will never ask students for fees, payments, deposits or purchases.',
  'I will not ask for unpaid work beyond what a listing says.',
  'I will not use student data for anything other than the listing they applied to.',
  'I will only post work that I or my organization offers.',
];

export function EmployerRegister() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [f, setF] = useState({ orgName: '', contactPerson: '', email: '', description: '', website: 'https://', password: '', confirm: '' });
  const [consent, setConsent] = useState(false);
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const redirect = useRedirectIfLoggedIn();
  if (redirect) return redirect;
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: FieldErrors = {};
    if (f.password !== f.confirm) errs.confirm = 'The two passwords do not match.';
    if (!consent) errs.consent = 'Please read the privacy notice and tick the box to agree.';
    if (!terms) errs.terms = 'Please accept the employer terms to register.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const { user } = await post<{ user: User }>('/api/auth/register/employer', {
        orgName: f.orgName, contactPerson: f.contactPerson, email: f.email, description: f.description,
        website: f.website, password: f.password, consent, terms,
      });
      setUser(user);
      toast.success('Registration sent. The administrator will check your details.');
      navigate('/employer/status', { replace: true });
    } catch (err) {
      setErrors(toFieldErrors(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthCard wide title="Register as an employer" description="Companies, alumni and individuals with remote work for students can register. An administrator checks your details before you can post listings.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <FormError message={errors._form} />
        <div className="grid gap-4 md:grid-cols-2">
          <TextField id="orgName" label="Organization or person name" value={f.orgName} onChange={set('orgName')} error={errors.orgName} hint="2 to 100 characters" />
          <TextField id="contactPerson" label="Contact person" value={f.contactPerson} onChange={set('contactPerson')} error={errors.contactPerson} hint="2 to 100 characters" />
        </div>
        <TextField id="email" label="Contact email" type="email" value={f.email} onChange={set('email')} error={errors.email} autoComplete="email" hint="Any domain. Students see it only after you shortlist them." />
        <div className="space-y-1.5">
          <Label htmlFor="description">Short description of your organization or work</Label>
          <Textarea id="description" rows={4} value={f.description} onChange={(e) => set('description')(e.target.value)} aria-invalid={Boolean(errors.description)} />
          <CharCount value={f.description} max={1000} min={50} />
          <FieldError message={errors.description} />
        </div>
        <TextField id="website" label="Website or public profile link (for example LinkedIn)" value={f.website} onChange={set('website')} error={errors.website} hint="Must start with https:// (at most 200 characters)" />
        <div className="grid gap-4 md:grid-cols-2">
          <TextField id="password" label="Password" type="password" value={f.password} onChange={set('password')} error={errors.password} autoComplete="new-password" hint="8 to 64 characters" />
          <TextField id="confirm" label="Confirm password" type="password" value={f.confirm} onChange={set('confirm')} error={errors.confirm} autoComplete="new-password" />
        </div>
        <PrivacyNoticeText compact />
        <ConsentBox id="consent" checked={consent} onChange={setConsent} error={errors.consent}>
          I have read the privacy notice and I agree to how Hirely uses my data.
        </ConsentBox>
        <div className="rounded-md border bg-muted/40 p-3 text-sm">
          <p className="mb-1 font-semibold">Employer terms</p>
          <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
            {EMPLOYER_TERMS.map((t) => <li key={t}>{t}</li>)}
          </ul>
          <p className="mt-2 text-muted-foreground">If these terms are broken, the administrator may remove your listings and suspend your account.</p>
        </div>
        <ConsentBox id="terms" checked={terms} onChange={setTerms} error={errors.terms}>
          I accept the employer terms.
        </ConsentBox>
        <Button type="submit" className="w-full" size="lg" disabled={busy}>Register</Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already registered? <Link to="/login" className="font-medium text-primary hover:underline">Log in</Link>
      </p>
    </AuthCard>
  );
}

// ---------- Password reset (REQ-F1-16, adapted: no email service) ----------

export function ForgotPassword() {
  const { teamEmail } = useAuth();
  return (
    <AuthCard title="Forgot your password?">
      <div className="space-y-4 text-sm">
        <p>
          Hirely does not send emails in this release. To reset your password, write to{' '}
          <a href={`mailto:${teamEmail}?subject=Hirely%20password%20reset`} className="font-medium text-primary hover:underline">{teamEmail}</a>{' '}
          from the email address of your Hirely account.
        </p>
        <p>
          The team will check the request and send you a one-time reset link. The link works once and stops working
          30 minutes after it is made.
        </p>
        <Button variant="outline" className="w-full" asChild>
          <Link to="/login">Back to log in</Link>
        </Button>
      </div>
    </AuthCard>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      setErrors({ confirm: 'The two passwords do not match.' });
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await post('/api/auth/reset', { token, password });
      setUser(null);
      setDone(true);
      toast.success('Your password was changed. Please log in.');
      window.setTimeout(() => navigate('/login', { replace: true }), 1500);
    } catch (err) {
      setErrors(toFieldErrors(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthCard title="Choose a new password">
      {!token ? (
        <FormError message="This reset link is not complete. Please open the full link you were sent." />
      ) : done ? (
        <SuccessNote>Your password was changed and every session was ended. Taking you to the log-in page…</SuccessNote>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <FormError message={errors._form} />
          <TextField id="password" label="New password" type="password" value={password} onChange={setPassword} error={errors.password} autoComplete="new-password" hint="8 to 64 characters (12 to 64 for administrators)" />
          <TextField id="confirm" label="Confirm new password" type="password" value={confirm} onChange={setConfirm} error={errors.confirm} autoComplete="new-password" />
          <Button type="submit" className="w-full" disabled={busy}>Save new password</Button>
        </form>
      )}
    </AuthCard>
  );
}
