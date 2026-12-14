import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, FileText, Mail, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Checkbox } from '../../components/ui/checkbox';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import {
  CharCount, ConfirmDialog, EmptyState, FieldError, FormError, PageHeader, PageSpinner, StatusBadge,
} from '../../components/common';
import { useAuth, User } from '../../contexts/AuthContext';
import { FieldErrors, get, post, put, toFieldErrors } from '../../lib/api';
import { APP_STATUS_LABELS, LEVEL_HELP, LEVEL_LABELS, addDays, fmtDate, pktToday } from '../../lib/format';

// ---------- Account status (REQ-F1-13, F1-17) ----------

export function EmployerStatus() {
  const { user, setUser, refresh } = useAuth();
  const emp = user?.employer;
  const [editing, setEditing] = useState(false);
  const [f, setF] = useState({ orgName: '', contactPerson: '', description: '', website: '' });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    refresh(); // the administrator may have changed the status since the last page load
  }, [refresh]);
  if (!user || !emp) return <PageSpinner />;

  const startEdit = () => {
    setF({ orgName: emp.orgName, contactPerson: emp.contactPerson, description: emp.description, website: emp.website });
    setErrors({});
    setEditing(true);
  };

  const resubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { user: updated } = await put<{ user: User }>('/api/account/employer-details', f);
      setUser(updated);
      setEditing(false);
      toast.success('Your details were sent in again. The administrator will check them.');
    } catch (err) {
      setErrors(toFieldErrors(err));
    } finally {
      setBusy(false);
    }
  };

  const messages: Record<string, string> = {
    pending: 'The administrator is checking your details against the verification guide. You can post listings once you are approved.',
    approved: 'Your account is approved. You can create listings and review applications.',
    rejected: emp.canResubmit
      ? 'Your registration was rejected for the reason below. You can correct your details and send them in once more.'
      : 'Your registration was rejected a second time, so it is final. Write to the team email on the Help page if you disagree.',
    suspended: 'Your account is suspended, so your listings were removed and you cannot reach applications or CVs.',
  };

  return (
    <div>
      <PageHeader title="Account status" subtitle={emp.orgName} />
      <div className="container mx-auto max-w-3xl space-y-6 px-4 py-8">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Status</CardTitle>
              <StatusBadge kind="employer" status={emp.status} />
            </div>
            <CardDescription>{messages[emp.status]}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {emp.reason && (emp.status === 'rejected' || emp.status === 'suspended') && (
              <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm">
                <span className="font-medium">Reason from the administrator:</span> {emp.reason}
              </div>
            )}
            {emp.status === 'approved' && (
              <Button asChild><Link to="/employer/listings">Go to my listings</Link></Button>
            )}
            {emp.canResubmit && !editing && <Button onClick={startEdit}>Edit and send again</Button>}
          </CardContent>
        </Card>

        {editing ? (
          <Card>
            <CardHeader><CardTitle>Edit your registration details</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={resubmit} className="space-y-4" noValidate>
                <FormError message={errors._form} />
                {([['orgName', 'Organization or person name', 100], ['contactPerson', 'Contact person', 100], ['website', 'Website or public profile link (https://)', 200]] as const).map(([k, label, max]) => (
                  <div key={k} className="space-y-1.5">
                    <Label htmlFor={k}>{label}</Label>
                    <Input id={k} value={f[k]} maxLength={max + 20} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
                    <FieldError message={errors[k]} />
                  </div>
                ))}
                <div className="space-y-1.5">
                  <Label htmlFor="description">Description</Label>
                  <Textarea id="description" rows={5} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
                  <CharCount value={f.description} max={1000} min={50} />
                  <FieldError message={errors.description} />
                </div>
                <div className="flex gap-2">
                  <Button type="submit" disabled={busy}>Send again for review</Button>
                  <Button type="button" variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Registration details</CardTitle>
              <CardDescription>
                {emp.status === 'approved'
                  ? 'These details were checked by the administrator and are now locked.'
                  : 'These are the details the administrator checks.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p><span className="font-medium">Organization:</span> {emp.orgName}</p>
              <p><span className="font-medium">Contact person:</span> {emp.contactPerson}</p>
              <p><span className="font-medium">Contact email:</span> {user.email}</p>
              <p><span className="font-medium">Website:</span> {emp.website}</p>
              <p className="whitespace-pre-wrap"><span className="font-medium">Description:</span> {emp.description}</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

// ---------- My listings (REQ-F3-7, F3-8) ----------

interface EmpListing {
  id: string;
  title: string;
  description: string;
  weeklyHours: number;
  level: string;
  deadline: string;
  status: string;
  reason: string | null;
  skills: { id: number; name: string }[];
  applicationCount: number;
}

export function EmployerListings() {
  const [listings, setListings] = useState<EmpListing[] | null>(null);
  const [error, setError] = useState('');
  const [closing, setClosing] = useState<EmpListing | null>(null);

  const load = () => {
    get<{ listings: EmpListing[] }>('/api/employer/listings').then((d) => setListings(d.listings)).catch((e) => setError(e.message));
  };
  useEffect(load, []);

  return (
    <div>
      <PageHeader title="My listings" subtitle="Each listing is checked by the administrator before students can see it.">
        <Button variant="secondary" asChild><Link to="/employer/listings/new"><Plus className="mr-1 h-4 w-4" /> New listing</Link></Button>
      </PageHeader>
      <div className="container mx-auto space-y-4 px-4 py-8">
        {error && <FieldError message={error} />}
        {!listings && !error && <PageSpinner />}
        {listings?.length === 0 && (
          <EmptyState title="You have no listings yet">
            <Button asChild><Link to="/employer/listings/new">Create your first listing</Link></Button>
          </EmptyState>
        )}
        {listings?.map((l) => {
          const editable = ['pending', 'approved', 'rejected'].includes(l.status);
          return (
            <Card key={l.id}>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-lg">{l.title}</CardTitle>
                    <CardDescription>
                      {l.weeklyHours} hours a week · {LEVEL_LABELS[l.level]} · deadline {fmtDate(l.deadline)}
                    </CardDescription>
                  </div>
                  <StatusBadge kind="listing" status={l.status} />
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {l.reason && (l.status === 'rejected' || l.status === 'removed') && (
                  <p className="rounded-md bg-destructive/5 p-2"><span className="font-medium">Reason:</span> {l.reason}</p>
                )}
                <div className="flex flex-wrap gap-1.5">{l.skills.map((s) => <Badge key={s.id} variant="secondary">{s.name}</Badge>)}</div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button asChild size="sm"><Link to={`/employer/listings/${l.id}/applications`}>Applications ({l.applicationCount})</Link></Button>
                  {editable && <Button asChild size="sm" variant="outline"><Link to={`/employer/listings/${l.id}/edit`}>{l.status === 'rejected' ? 'Edit and send again' : 'Edit'}</Link></Button>}
                  {editable && <Button size="sm" variant="outline" className="text-destructive" onClick={() => setClosing(l)}>Close listing</Button>}
                  {!editable && <span className="text-xs text-muted-foreground">This listing can no longer be changed. To offer the work again, create a new listing.</span>}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
      <ConfirmDialog
        open={Boolean(closing)}
        onOpenChange={(o) => !o && setClosing(null)}
        title="Close this listing?"
        description={<>
          <strong>{closing?.title}</strong> will take no more applications and leave the search. Applications already sent stay
          with you and in the students' trackers. A closed listing cannot be opened again.
        </>}
        confirmLabel="Close listing"
        onConfirm={async () => {
          await post(`/api/employer/listings/${closing!.id}/close`);
          toast.success('The listing was closed.');
          load();
        }}
      />
    </div>
  );
}

// ---------- Create and edit a listing (REQ-F3-2 to F3-5) ----------

interface SkillGroup { group: string; skills: { id: number; name: string }[] }

export function ListingForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const editing = Boolean(id);
  const today = pktToday();
  const [groups, setGroups] = useState<SkillGroup[]>([]);
  const [f, setF] = useState({ title: '', description: '', weeklyHours: '', level: '', deadline: addDays(today, 30) });
  const [skillIds, setSkillIds] = useState<number[]>([]);
  const [status, setStatus] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(!editing);

  useEffect(() => {
    get<{ groups: SkillGroup[] }>('/api/skills').then((d) => setGroups(d.groups)).catch(() => {});
    if (editing) {
      get<{ listing: EmpListing }>(`/api/employer/listings/${id}`)
        .then(({ listing }) => {
          setF({
            title: listing.title, description: listing.description, weeklyHours: String(listing.weeklyHours),
            level: listing.level, deadline: listing.deadline < addDays(today, 1) ? addDays(today, 1) : listing.deadline,
          });
          setSkillIds(listing.skills.map((s) => s.id));
          setStatus(listing.status);
          setLoaded(true);
        })
        .catch((e) => {
          setErrors({ _form: e.message });
          setLoaded(true);
        });
    }
  }, [id, editing, today]);

  const toggleSkill = (sid: number) => {
    setSkillIds((cur) => (cur.includes(sid) ? cur.filter((x) => x !== sid) : cur.length >= 5 ? cur : [...cur, sid]));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: FieldErrors = {};
    if (skillIds.length < 1) errs.skillIds = 'Please choose between 1 and 5 skills.';
    if (!f.level) errs.level = 'Please choose an experience level.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const body = { ...f, weeklyHours: Number(f.weeklyHours), skillIds };
    setBusy(true);
    try {
      if (editing) await put(`/api/employer/listings/${id}`, body);
      else await post('/api/employer/listings', body);
      toast.success(editing ? 'Changes saved. The listing is waiting for the administrator to review it again.' : 'Listing sent. It is waiting for the administrator to review it.');
      navigate('/employer/listings');
    } catch (err) {
      setErrors(toFieldErrors(err));
    } finally {
      setBusy(false);
    }
  };

  if (!loaded) return <PageSpinner />;
  if (editing && status && !['pending', 'approved', 'rejected'].includes(status)) {
    return (
      <div className="container mx-auto max-w-2xl px-4 py-16">
        <EmptyState title={`This listing is ${status} and can no longer be changed`}>
          <Button asChild><Link to="/employer/listings">Back to my listings</Link></Button>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <Button variant="ghost" className="mb-4" onClick={() => navigate('/employer/listings')}>
        <ArrowLeft className="mr-2 h-4 w-4" /> My listings
      </Button>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">{editing ? 'Edit listing' : 'New listing'}</CardTitle>
          <CardDescription>
            {editing && status === 'approved'
              ? 'Saving changes hides this listing from students until the administrator approves it again.'
              : 'The administrator checks every listing before students can see it.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-5" noValidate>
            <FormError message={errors._form} />
            <div className="space-y-1.5">
              <Label htmlFor="title">Title</Label>
              <Input id="title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
              <CharCount value={f.title} max={100} min={5} />
              <FieldError message={errors.title} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="description">Description of the work</Label>
              <Textarea id="description" rows={8} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
              <CharCount value={f.description} max={3000} min={50} />
              <p className="text-xs text-muted-foreground">Plain text. Do not ask for fees, deposits or bank details, and do not add links other than your checked website.</p>
              <FieldError message={errors.description} />
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="weeklyHours">Hours per week</Label>
                <Input id="weeklyHours" type="number" min={1} max={40} step={1} value={f.weeklyHours} onChange={(e) => setF({ ...f, weeklyHours: e.target.value })} />
                <p className="text-xs text-muted-foreground">Whole number, 1 to 40</p>
                <FieldError message={errors.weeklyHours} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="level">Experience level</Label>
                <Select value={f.level} onValueChange={(v) => setF({ ...f, level: v })}>
                  <SelectTrigger id="level"><SelectValue placeholder="Choose a level" /></SelectTrigger>
                  <SelectContent>
                    {Object.keys(LEVEL_LABELS).map((l) => <SelectItem key={l} value={l}>{LEVEL_LABELS[l]}</SelectItem>)}
                  </SelectContent>
                </Select>
                {f.level && <p className="text-xs text-muted-foreground">{LEVEL_HELP[f.level]}</p>}
                <FieldError message={errors.level} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="deadline">Application deadline</Label>
                <Input id="deadline" type="date" min={addDays(today, 1)} max={addDays(today, 90)} value={f.deadline} onChange={(e) => setF({ ...f, deadline: e.target.value })} />
                <p className="text-xs text-muted-foreground">1 to 90 days from today; closes 23:59 PKT</p>
                <FieldError message={errors.deadline} />
              </div>
            </div>
            <fieldset className="space-y-3">
              <legend className="text-sm font-medium">Skills ({skillIds.length} of at most 5 chosen)</legend>
              <div className="grid gap-4 md:grid-cols-2">
                {groups.map((g) => (
                  <div key={g.group}>
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{g.group}</p>
                    {g.skills.map((s) => (
                      <div key={s.id} className="flex items-center gap-2 py-0.5">
                        <Checkbox
                          id={`s-${s.id}`}
                          checked={skillIds.includes(s.id)}
                          disabled={!skillIds.includes(s.id) && skillIds.length >= 5}
                          onCheckedChange={() => toggleSkill(s.id)}
                        />
                        <Label htmlFor={`s-${s.id}`} className="cursor-pointer text-sm font-normal">{s.name}</Label>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
              <FieldError message={errors.skillIds} />
            </fieldset>
            <div className="flex gap-3">
              <Button type="submit" size="lg" disabled={busy}>{editing ? 'Save and send for review' : 'Send for review'}</Button>
              <Button type="button" size="lg" variant="outline" onClick={() => navigate('/employer/listings')}>Cancel</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

// ---------- Applications for one listing (REQ-F6-5, F6-6, F6-9, F7-3) ----------

interface EmpApp {
  id: string;
  studentName: string;
  appliedDate: string;
  note: string | null;
  status: string;
  hasCv: boolean;
  nextStatuses: string[];
  studentEmail: string | null;
}

export function ListingApplications() {
  const { id } = useParams();
  const [data, setData] = useState<{ listing: { id: string; title: string; status: string }; applications: EmpApp[]; hidden: boolean } | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState<{ app: EmpApp; status: string } | null>(null);

  const load = () => {
    get(`/api/employer/listings/${id}/applications`).then(setData).catch((e) => setError(e.message));
  };
  useEffect(load, [id]);

  const change = async (app: EmpApp, status: string) => {
    await post(`/api/employer/applications/${app.id}/status`, { status });
    toast.success(`${app.studentName} is now ${APP_STATUS_LABELS[status]}.`);
    load();
  };

  const openCv = async (app: EmpApp) => {
    try {
      const { url } = await get<{ url: string }>(`/api/employer/applications/${app.id}/cv`);
      window.open(url, '_blank', 'noopener');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not open the CV.');
    }
  };

  if (error) return <div className="container mx-auto max-w-2xl px-4 py-16"><EmptyState title={error}><Button asChild><Link to="/employer/listings">Back to my listings</Link></Button></EmptyState></div>;
  if (!data) return <PageSpinner />;

  return (
    <div>
      <PageHeader title={data.listing.title} subtitle="Applications for this listing">
        <StatusBadge kind="listing" status={data.listing.status} />
      </PageHeader>
      <div className="container mx-auto space-y-4 px-4 py-8">
        <Button variant="ghost" asChild><Link to="/employer/listings"><ArrowLeft className="mr-2 h-4 w-4" /> My listings</Link></Button>
        {data.hidden && (
          <EmptyState title="These applications are no longer available">
            <p className="text-muted-foreground">Applications and CVs stay open to you for 90 days after a listing closes, and never after it is removed.</p>
          </EmptyState>
        )}
        {!data.hidden && data.applications.length === 0 && <EmptyState title="No applications yet" />}
        {data.applications.map((a) => (
          <Card key={a.id}>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-lg">{a.studentName}</CardTitle>
                  <CardDescription>Applied {fmtDate(a.appliedDate)}</CardDescription>
                </div>
                <StatusBadge kind="application" status={a.status} />
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p className="whitespace-pre-wrap">{a.note ? a.note : <span className="text-muted-foreground">No note.</span>}</p>
              {a.studentEmail && (
                <p className="flex items-center gap-2 rounded-md bg-secondary p-3 text-secondary-foreground">
                  <Mail className="h-4 w-4" aria-hidden="true" /> Student email:{' '}
                  <a className="font-medium text-primary hover:underline" href={`mailto:${a.studentEmail}`}>{a.studentEmail}</a>
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                {a.hasCv && <Button size="sm" variant="outline" onClick={() => openCv(a)}><FileText className="mr-1 h-4 w-4" /> Open CV</Button>}
                {a.nextStatuses.map((s) => (
                  <Button
                    key={s}
                    size="sm"
                    variant={s === 'rejected' ? 'outline' : 'default'}
                    className={s === 'rejected' ? 'text-destructive' : ''}
                    onClick={() => (s === 'accepted' || s === 'rejected' ? setPending({ app: a, status: s }) : change(a, s).catch((err) => toast.error(err.message)))}
                  >
                    {s === 'rejected' ? 'Reject' : `Move to ${APP_STATUS_LABELS[s]}`}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <ConfirmDialog
        open={Boolean(pending)}
        onOpenChange={(o) => !o && setPending(null)}
        title={pending?.status === 'accepted' ? 'Accept this application?' : 'Reject this application?'}
        description={`${pending?.app.studentName} will be set to ${pending ? APP_STATUS_LABELS[pending.status] : ''}. This is final and cannot be changed later.`}
        confirmLabel={pending?.status === 'accepted' ? 'Accept' : 'Reject'}
        destructive={pending?.status === 'rejected'}
        onConfirm={() => change(pending!.app, pending!.status)}
      />
    </div>
  );
}
