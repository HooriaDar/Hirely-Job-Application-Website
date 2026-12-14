import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation } from 'react-router';
import { AlertTriangle, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from './ui/alert-dialog';
import { homeFor, Role, useAuth } from '../contexts/AuthContext';
import { onPendingChange, toFieldErrors } from '../lib/api';
import { APP_STATUS_LABELS, LISTING_STATUS_LABELS, EMPLOYER_STATUS_LABELS } from '../lib/format';

// ---------- Form helpers (UI-4, UI-8) ----------

export function FieldError({ message, id }: { message?: string; id?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="text-sm font-medium text-destructive">
      {message}
    </p>
  );
}

export function CharCount({ value, max, min }: { value: string; max: number; min?: number }) {
  const n = value.trim().length;
  const over = n > max;
  return (
    <p className={`text-xs ${over ? 'text-destructive font-medium' : 'text-muted-foreground'}`} aria-live="polite">
      {n.toLocaleString('en-US')} / {max.toLocaleString('en-US')} characters{min ? ` (at least ${min})` : ''}
    </p>
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div role="alert" className="rounded-md border border-destructive bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
      {message}
    </div>
  );
}

// ---------- Badges ----------

export function VerifiedBadge({ className = '' }: { className?: string }) {
  return (
    <Badge className={`gap-1 bg-primary text-primary-foreground ${className}`} title="Checked and approved by the Hirely administrator">
      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
      Verified
    </Badge>
  );
}

const STATUS_STYLES: Record<string, string> = {
  submitted: 'bg-secondary text-secondary-foreground',
  under_review: 'bg-accent text-accent-foreground',
  shortlisted: 'bg-primary/15 text-primary',
  accepted: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200',
  rejected: 'bg-destructive/10 text-destructive',
  pending: 'bg-secondary text-secondary-foreground',
  approved: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200',
  closed: 'bg-muted text-muted-foreground',
  removed: 'bg-destructive/10 text-destructive',
  suspended: 'bg-destructive/10 text-destructive',
};

export function StatusBadge({ status, kind }: { status: string; kind: 'application' | 'listing' | 'employer' }) {
  const labels = kind === 'application' ? APP_STATUS_LABELS : kind === 'listing' ? LISTING_STATUS_LABELS : EMPLOYER_STATUS_LABELS;
  return <Badge className={STATUS_STYLES[status] || ''}>{labels[status] || status}</Badge>;
}

// ---------- Safety note (SAFE-2) ----------

export function SafetyNote() {
  return (
    <div className="rounded-lg border border-border bg-secondary p-4 text-sm text-secondary-foreground">
      <div className="mb-2 flex items-center gap-2 font-semibold">
        <AlertTriangle className="h-4 w-4 text-primary" aria-hidden="true" />
        Stay safe
      </div>
      <ul className="list-disc space-y-1 pl-5">
        <li>Never pay a fee or deposit to apply.</li>
        <li>Never give bank, card or identity document details.</li>
        <li>Never do unpaid work beyond what the listing says.</li>
        <li>Report anything that looks wrong.</li>
      </ul>
    </div>
  );
}

// ---------- Layout helpers ----------

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <section className="bg-primary py-10 text-primary-foreground">
      <div className="container mx-auto flex flex-col gap-4 px-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="mb-1 text-3xl md:text-4xl">{title}</h1>
          {subtitle && <p className="text-primary-foreground/85">{subtitle}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}

export function PageSpinner() {
  return (
    <div className="flex justify-center py-20 text-muted-foreground" role="status">
      <Loader2 className="h-8 w-8 animate-spin" aria-hidden="true" />
      <span className="sr-only">Loading</span>
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-lg bg-card py-12 text-center shadow-sm">
      <h3 className="mb-2 text-xl font-semibold text-muted-foreground">{title}</h3>
      {children}
    </div>
  );
}

export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <nav className="mt-8 flex items-center justify-center gap-3" aria-label="Pages">
      <Button variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Previous
      </Button>
      <span className="text-sm text-muted-foreground">
        Page {page} of {pages}
      </span>
      <Button variant="outline" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Next
      </Button>
    </nav>
  );
}

// ---------- Loading indicator while the API wakes up (UI-9, CI-7) ----------

export function LoadingIndicator() {
  const [visible, setVisible] = useState(false);
  const [slow, setSlow] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    let active = false;
    const clear = () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
    };
    return onPendingChange((n) => {
      if (n > 0 && !active) {
        active = true;
        timers.current.push(window.setTimeout(() => setVisible(true), 300));
        timers.current.push(window.setTimeout(() => setSlow(true), 10_000));
      } else if (n === 0 && active) {
        active = false;
        clear();
        setVisible(false);
        setSlow(false);
      }
    });
  }, []);

  if (!visible) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[100]" role="status" aria-live="polite">
      <div className="h-1 w-full animate-pulse bg-primary" />
      <div className="mx-auto mt-3 flex w-fit items-center gap-2 rounded-full border bg-card px-4 py-2 text-sm shadow-lg">
        <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
        <span>{slow ? 'Loading… The server is starting. This can take up to a minute.' : 'Loading…'}</span>
      </div>
    </div>
  );
}

// ---------- Route guards (REQ-F1-10, F1-11, SEC-1) ----------

function NotAuthorized({ to }: { to: string }) {
  useEffect(() => {
    toast.error('You are not authorized to open that page.');
  }, []);
  return <Navigate to={to} replace />;
}

export function RequireRole({ roles, children, approvedEmployer = false }: {
  roles: Role[];
  children: React.ReactNode;
  approvedEmployer?: boolean;
}) {
  const { user, loading, loggedOut } = useAuth();
  const location = useLocation();
  if (loading) return <PageSpinner />;
  if (!user && loggedOut) return <Navigate to="/" replace />;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  if (user.needsPrivacy) return <Navigate to="/privacy/accept" replace />;
  if (!roles.includes(user.role)) return <NotAuthorized to={homeFor(user)} />;
  if (approvedEmployer && user.role === 'employer' && user.employer?.status !== 'approved') {
    return <Navigate to="/employer/status" replace />;
  }
  return <>{children}</>;
}

// ---------- Confirmation dialogs (UI-6, SAFE-4) ----------

export function ConfirmDialog({
  open, onOpenChange, title, description, confirmLabel, destructive = true, onConfirm,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description: React.ReactNode;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => Promise<void> | void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div>{description}</div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={busy}
            className={destructive ? 'bg-destructive text-white hover:bg-destructive/90' : ''}
            onClick={async (e) => {
              e.preventDefault();
              setBusy(true);
              try {
                await onConfirm();
                onOpenChange(false);
              } catch (err) {
                toast.error(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
              } finally {
                setBusy(false);
              }
            }}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// A confirmation that also asks for a written reason (10 to 500 characters), e.g. rejecting or suspending.
export function ReasonDialog({
  open, onOpenChange, title, description, confirmLabel, optional = false, onConfirm,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description: React.ReactNode;
  confirmLabel: string;
  optional?: boolean;
  onConfirm: (reason: string) => Promise<void>;
}) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) {
      setText('');
      setError('');
    }
  }, [open]);
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div>{description}</div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-2">
          <Label htmlFor="reason-text">Reason {optional ? '(optional)' : '(10 to 500 characters, the employer sees it)'}</Label>
          <Textarea id="reason-text" rows={4} value={text} onChange={(e) => setText(e.target.value)} aria-invalid={Boolean(error)} />
          <CharCount value={text} max={500} min={optional ? undefined : 10} />
          <FieldError message={error} />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={busy}
            className="bg-destructive text-white hover:bg-destructive/90"
            onClick={async (e) => {
              e.preventDefault();
              const t = text.trim();
              if (!optional && (t.length < 10 || t.length > 500)) {
                setError('Please write a reason of 10 to 500 characters.');
                return;
              }
              setBusy(true);
              try {
                await onConfirm(t);
                onOpenChange(false);
              } catch (err) {
                setError(Object.values(toFieldErrors(err))[0]);
              } finally {
                setBusy(false);
              }
            }}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function SuccessNote({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-md border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-900 dark:border-green-800 dark:bg-green-950/40 dark:text-green-200">
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}
