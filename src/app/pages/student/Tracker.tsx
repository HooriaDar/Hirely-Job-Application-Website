import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { AlertCircle, Calendar, Clock, ExternalLink, FileText, Flag, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { EmptyState, FieldError, PageHeader, PageSpinner, StatusBadge } from '../../components/common';
import { ReportDialog } from '../../components/ReportDialog';
import { get, patch } from '../../lib/api';
import { addDays, fmtDate } from '../../lib/format';

interface TrackedApp {
  id: string;
  listingId: string | null;
  listingTitle: string;
  employerName: string;
  note: string | null;
  status: string;
  appliedDate: string;
  deadline: string | null;
  followUpDate: string;
  maxFollowUpDate: string;
  listingNote: string | null;
  canReport: boolean;
  reported: boolean;
  canViewListing: boolean;
  hasCv: boolean;
  employerEmail: string | null;
}

const FINAL = ['accepted', 'rejected'];

function FollowUpEditor({ app, today, onSaved }: { app: TrackedApp; today: string; onSaved: (d: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(app.followUpDate);
  const [error, setError] = useState('');
  const min = addDays(today, 1);

  const save = async () => {
    setError('');
    if (!value || value < min || value > app.maxFollowUpDate) {
      setError(`Pick a date from ${fmtDate(min)} to ${fmtDate(app.maxFollowUpDate)}.`);
      return;
    }
    try {
      await patch(`/api/applications/${app.id}/follow-up`, { date: value });
      onSaved(value);
      setEditing(false);
      toast.success('Follow-up date saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the date.');
    }
  };

  if (!editing) {
    return (
      <Button variant="link" size="sm" className="h-auto p-0" onClick={() => { setValue(app.followUpDate); setEditing(true); }}>
        Change
      </Button>
    );
  }
  return (
    <div className="mt-2 space-y-1">
      <Label htmlFor={`fu-${app.id}`} className="text-xs">New follow-up date</Label>
      <div className="flex flex-wrap items-center gap-2">
        <Input id={`fu-${app.id}`} type="date" className="h-9 w-44" min={min} max={app.maxFollowUpDate} value={value} onChange={(e) => setValue(e.target.value)} />
        <Button size="sm" onClick={save}>Save</Button>
        <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
      </div>
      <FieldError message={error} />
    </div>
  );
}

export function Tracker() {
  const { hash } = useLocation();
  const [apps, setApps] = useState<TrackedApp[] | null>(null);
  const [today, setToday] = useState('');
  const [error, setError] = useState('');
  const [sort, setSort] = useState<'applied' | 'deadline' | 'followup'>('applied');
  const [reportFor, setReportFor] = useState<TrackedApp | null>(null);

  const load = () => {
    get<{ applications: TrackedApp[]; today: string }>('/api/applications')
      .then((d) => {
        setApps(d.applications);
        setToday(d.today);
      })
      .catch((err) => setError(err.message));
  };
  useEffect(load, []);

  useEffect(() => {
    if (apps && hash) document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [apps, hash]);

  const openCv = async (app: TrackedApp) => {
    try {
      const { url } = await get<{ url: string }>(`/api/applications/${app.id}/cv`);
      window.open(url, '_blank', 'noopener');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not open the CV.');
    }
  };

  if (error) return <div className="container mx-auto px-4 py-12"><FieldError message={error} /></div>;
  if (!apps) return <PageSpinner />;

  const sorted = [...apps].sort((a, b) => {
    if (sort === 'deadline') return (a.deadline || '9999').localeCompare(b.deadline || '9999');
    if (sort === 'followup') return a.followUpDate.localeCompare(b.followUpDate);
    return b.appliedDate.localeCompare(a.appliedDate);
  });

  return (
    <div>
      <PageHeader title="My applications" subtitle="Every application with its status, deadline and your follow-up date. Refresh to see new statuses.">
        <Button variant="secondary" onClick={load}>Refresh</Button>
      </PageHeader>
      <div className="container mx-auto px-4 py-8">
        {apps.length === 0 ? (
          <EmptyState title="No applications yet">
            <p className="mb-4 text-muted-foreground">Apply to a listing and it will appear here.</p>
            <Button asChild><Link to="/jobs">Find work</Link></Button>
          </EmptyState>
        ) : (
          <>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">{apps.length} {apps.length === 1 ? 'application' : 'applications'}</p>
              <div className="flex items-center gap-2">
                <Label htmlFor="tracker-sort" className="text-sm">Sort by</Label>
                <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
                  <SelectTrigger id="tracker-sort" className="w-52"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="applied">Date applied (newest)</SelectItem>
                    <SelectItem value="deadline">Deadline (earliest)</SelectItem>
                    <SelectItem value="followup">Follow-up date (earliest)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-4">
              {sorted.map((app) => {
                const final = FINAL.includes(app.status);
                const followUpDue = !final && app.followUpDate <= today;
                const deadlinePassed = Boolean(app.deadline && app.deadline < today);
                const highlight = followUpDue || deadlinePassed;
                return (
                  <Card key={app.id} id={`app-${app.id}`} className={highlight ? 'border-2 border-amber-400' : ''}>
                    <CardHeader className="pb-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <CardTitle className="text-lg">{app.listingTitle}</CardTitle>
                          <CardDescription>{app.employerName}</CardDescription>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {app.listingNote && <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">{app.listingNote}</span>}
                          <StatusBadge kind="application" status={app.status} />
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                      <div className="grid gap-3 sm:grid-cols-3">
                        <p className="flex items-center gap-2 text-muted-foreground"><Calendar className="h-4 w-4" aria-hidden="true" /> Applied {fmtDate(app.appliedDate)}</p>
                        <p className={`flex items-center gap-2 ${deadlinePassed ? 'font-medium text-amber-700 dark:text-amber-400' : 'text-muted-foreground'}`}>
                          <Clock className="h-4 w-4" aria-hidden="true" /> {app.deadline ? `Deadline ${fmtDate(app.deadline)}${deadlinePassed ? ' (passed)' : ''}` : 'No deadline available'}
                        </p>
                        <div className={followUpDue ? 'font-medium text-amber-700 dark:text-amber-400' : 'text-muted-foreground'}>
                          <div className="flex flex-wrap items-center gap-2">
                            <AlertCircle className="h-4 w-4" aria-hidden="true" /> Follow up {fmtDate(app.followUpDate)}{followUpDue ? ' (due)' : ''}
                            {!final && <FollowUpEditor app={app} today={today} onSaved={(d) => setApps(apps.map((a) => (a.id === app.id ? { ...a, followUpDate: d } : a)))} />}
                          </div>
                        </div>
                      </div>
                      {app.note && <p className="border-t pt-3 text-muted-foreground"><span className="font-medium text-foreground">Your note:</span> {app.note}</p>}
                      {app.employerEmail && (
                        <p className="flex items-center gap-2 rounded-md bg-secondary p-3 text-secondary-foreground">
                          <Mail className="h-4 w-4" aria-hidden="true" /> Employer contact email:{' '}
                          <a className="font-medium text-primary hover:underline" href={`mailto:${app.employerEmail}`}>{app.employerEmail}</a>
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2 pt-1">
                        {app.canViewListing && app.listingId && (
                          <Button asChild variant="outline" size="sm">
                            <Link to={`/jobs/${app.listingId}`}><ExternalLink className="mr-1 h-4 w-4" /> View listing</Link>
                          </Button>
                        )}
                        {app.hasCv && (
                          <Button variant="outline" size="sm" onClick={() => openCv(app)}><FileText className="mr-1 h-4 w-4" /> My CV</Button>
                        )}
                        {(app.canReport || app.reported) && app.listingId && (
                          <Button variant="outline" size="sm" disabled={app.reported} onClick={() => setReportFor(app)}>
                            <Flag className="mr-1 h-4 w-4" /> {app.reported ? 'Reported' : 'Report'}
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </div>
      {reportFor?.listingId && (
        <ReportDialog open={Boolean(reportFor)} onOpenChange={(o) => !o && setReportFor(null)} kind="listing" targetId={reportFor.listingId} onDone={load} />
      )}
    </div>
  );
}
