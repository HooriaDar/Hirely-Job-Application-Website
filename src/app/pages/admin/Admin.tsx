import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Copy, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import {
  ConfirmDialog, EmptyState, FieldError, FormError, PageHeader, PageSpinner, ReasonDialog, StatusBadge,
} from '../../components/common';
import { FieldErrors, del, get, post, put, toFieldErrors } from '../../lib/api';
import { LEVEL_LABELS, fmtDate, fmtDateTime, pktToday } from '../../lib/format';

type ReasonAction = { title: string; description: React.ReactNode; confirmLabel: string; optional?: boolean; run: (reason: string) => Promise<void> };

function useList<T>(path: string, key: string) {
  const [items, setItems] = useState<T[] | null>(null);
  const [error, setError] = useState('');
  const load = () => {
    get(path).then((d) => { setItems(d[key]); setError(''); }).catch((e) => setError(e.message));
  };
  useEffect(load, [path]);
  return { items, error, load };
}

function ListState({ items, error, empty }: { items: unknown[] | null; error: string; empty: string }) {
  if (error) return <FieldError message={error} />;
  if (!items) return <PageSpinner />;
  if (items.length === 0) return <EmptyState title={empty} />;
  return null;
}

// ---------- Employers ----------

interface AdminEmployer {
  id: string; orgName: string; contactPerson: string; description: string; website: string; email: string;
  status: string; reason: string | null; resubmitted: boolean; submittedAt: string; listingCount: number;
}

function EmployerCard({ e, actions }: { e: AdminEmployer; actions: React.ReactNode }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="text-lg">{e.orgName}</CardTitle>
            <CardDescription>{e.contactPerson} · {e.email} · registered {fmtDateTime(e.submittedAt)}{e.resubmitted ? ' (second submission)' : ''}</CardDescription>
          </div>
          <StatusBadge kind="employer" status={e.status} />
        </div>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p className="whitespace-pre-wrap">{e.description}</p>
        <a href={e.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
          {e.website} <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
        {e.reason && <p className="text-muted-foreground"><span className="font-medium">Reason:</span> {e.reason}</p>}
        <div className="flex flex-wrap gap-2">{actions}</div>
      </CardContent>
    </Card>
  );
}

function EmployersTab({ ask }: { ask: (a: ReasonAction) => void }) {
  const { items, error, load } = useList<AdminEmployer>('/api/admin/employers', 'employers');
  const [approve, setApprove] = useState<AdminEmployer | null>(null);
  const queue = items?.filter((e) => e.status === 'pending') ?? null;
  const others = items?.filter((e) => e.status !== 'pending') ?? null;

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Employers waiting for verification (oldest first)</h2>
        <p className="text-sm text-muted-foreground">Check VG-1 to VG-4 of the administrator guide: the link works and belongs to them, the email matches, and nothing asks for money or bank details.</p>
        <ListState items={queue} error={error} empty="No employers are waiting." />
        {queue?.map((e) => (
          <EmployerCard key={e.id} e={e} actions={<>
            <Button size="sm" onClick={() => setApprove(e)}>Approve</Button>
            <Button size="sm" variant="outline" className="text-destructive" onClick={() => ask({
              title: `Reject ${e.orgName}?`,
              description: e.resubmitted ? 'This is their second submission, so a rejection is final.' : 'The employer sees the reason and may correct the details once.',
              confirmLabel: 'Reject',
              run: async (reason) => { await post(`/api/admin/employers/${e.id}/reject`, { reason }); toast.success('Employer rejected.'); load(); },
            })}>Reject</Button>
          </>} />
        ))}
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">All other employers</h2>
        {others && others.length === 0 && <EmptyState title="No other employers yet." />}
        {others?.map((e) => (
          <EmployerCard key={e.id} e={e} actions={<>
            {e.status === 'approved' && (
              <Button size="sm" variant="outline" className="text-destructive" onClick={() => ask({
                title: `Suspend ${e.orgName}?`,
                description: 'All its listings are removed with the reason "Employer suspended", and it can no longer reach applications or CVs. Lifting the suspension later does not bring the listings back.',
                confirmLabel: 'Suspend',
                run: async (reason) => { await post(`/api/admin/employers/${e.id}/suspend`, { reason }); toast.success('Employer suspended.'); load(); },
              })}>Suspend</Button>
            )}
            {e.status === 'suspended' && (
              <Button size="sm" variant="outline" onClick={() => ask({
                title: `Lift the suspension of ${e.orgName}?`,
                description: 'The employer becomes Approved again. Listings removed by the suspension stay removed.',
                confirmLabel: 'Lift suspension',
                optional: true,
                run: async (reason) => { await post(`/api/admin/employers/${e.id}/reinstate`, { reason }); toast.success('Suspension lifted.'); load(); },
              })}>Lift suspension</Button>
            )}
          </>} />
        ))}
      </section>
      <ConfirmDialog
        open={Boolean(approve)}
        onOpenChange={(o) => !o && setApprove(null)}
        title={`Approve ${approve?.orgName}?`}
        description="Approve only if the employer passes every check that applies in the verification guide."
        confirmLabel="Approve"
        destructive={false}
        onConfirm={async () => { await post(`/api/admin/employers/${approve!.id}/approve`); toast.success('Employer approved.'); load(); }}
      />
    </div>
  );
}

// ---------- Listings ----------

interface AdminListing {
  id: string; title: string; description: string; weeklyHours: number; level: string; deadline: string; status: string;
  reason: string | null; submittedAt: string; skills: { id: number; name: string }[];
  employer: { id: string; name: string; website: string; status: string }; openReports: number;
}

function ListingCardAdmin({ l, actions }: { l: AdminListing; actions: React.ReactNode }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="text-lg">{l.title}</CardTitle>
            <CardDescription>
              {l.employer.name} · {l.weeklyHours} hours a week · {LEVEL_LABELS[l.level]} · deadline {fmtDate(l.deadline)} · submitted {fmtDateTime(l.submittedAt)}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {l.openReports > 0 && <Badge className="bg-destructive/10 text-destructive">{l.openReports} open reports</Badge>}
            <StatusBadge kind="listing" status={l.status} />
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="flex flex-wrap gap-1.5">{l.skills.map((s) => <Badge key={s.id} variant="secondary">{s.name}</Badge>)}</div>
        <p className="max-h-48 overflow-y-auto whitespace-pre-wrap rounded-md bg-muted/50 p-3">{l.description}</p>
        <div className="flex flex-wrap gap-2">{actions}</div>
      </CardContent>
    </Card>
  );
}

function ListingsTab({ ask }: { ask: (a: ReasonAction) => void }) {
  const queue = useList<AdminListing>('/api/admin/listings/queue', 'listings');
  const all = useList<AdminListing>('/api/admin/listings', 'listings');
  const [approve, setApprove] = useState<AdminListing | null>(null);
  const reload = () => { queue.load(); all.load(); };
  const removeAction = (l: AdminListing): ReasonAction => ({
    title: `Remove "${l.title}"?`,
    description: 'Students stop seeing it at once, and the employer sees it as Removed with your reason. Removal is final. Open reports on it are closed.',
    confirmLabel: 'Remove listing',
    run: async (reason) => { await post(`/api/admin/listings/${l.id}/remove`, { reason }); toast.success('Listing removed.'); reload(); },
  });

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Listings waiting for review (oldest first)</h2>
        <p className="text-sm text-muted-foreground">Check VG-5 and VG-6: no fees, deposits, purchases, bank, card or identity details; no unpaid work beyond a short described task; no links except the employer's checked website.</p>
        <ListState items={queue.items} error={queue.error} empty="No listings are waiting." />
        {queue.items?.map((l) => (
          <ListingCardAdmin key={l.id} l={l} actions={<>
            <Button size="sm" onClick={() => setApprove(l)}>Approve</Button>
            <Button size="sm" variant="outline" className="text-destructive" onClick={() => ask({
              title: `Reject "${l.title}"?`,
              description: 'The employer sees the reason and can edit the listing and send it in again.',
              confirmLabel: 'Reject',
              run: async (reason) => { await post(`/api/admin/listings/${l.id}/reject`, { reason }); toast.success('Listing rejected.'); reload(); },
            })}>Reject</Button>
          </>} />
        ))}
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">All listings (take one down at once if needed)</h2>
        <ListState items={all.items} error={all.error} empty="No listings yet." />
        {all.items?.filter((l) => l.status !== 'pending').map((l) => (
          <ListingCardAdmin key={l.id} l={l} actions={
            <Button size="sm" variant="outline" className="text-destructive" onClick={() => ask(removeAction(l))}>Remove listing</Button>
          } />
        ))}
      </section>
      <ConfirmDialog
        open={Boolean(approve)}
        onOpenChange={(o) => !o && setApprove(null)}
        title={`Approve "${approve?.title}"?`}
        description="Students will see it with the verified badge until its deadline. Approve only if it passes every check that applies."
        confirmLabel="Approve"
        destructive={false}
        onConfirm={async () => { await post(`/api/admin/listings/${approve!.id}/approve`); toast.success('Listing approved.'); reload(); }}
      />
    </div>
  );
}

// ---------- Reports ----------

interface AdminReport {
  id: string; reason: string; comment: string | null; createdAt: string; reporterName: string; openReportsForListing: number;
  listing: { id: string; title: string; status: string }; employer: { id: string; name: string; status: string };
}

function ReportsTab({ ask }: { ask: (a: ReasonAction) => void }) {
  const { items, error, load } = useList<AdminReport>('/api/admin/reports', 'reports');
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-semibold">Open reports (oldest first)</h2>
      <ListState items={items} error={error} empty="No open reports." />
      {items?.map((r) => (
        <Card key={r.id}>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">{r.listing.title}</CardTitle>
            <CardDescription>
              {r.employer.name} ({r.employer.status}) · listing {r.listing.status} · {r.openReportsForListing} open {r.openReportsForListing === 1 ? 'report' : 'reports'} on this listing
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p><span className="font-medium">Reason:</span> {r.reason}</p>
            {r.comment && <p className="whitespace-pre-wrap"><span className="font-medium">Comment:</span> {r.comment}</p>}
            <p className="text-muted-foreground">Reported by {r.reporterName} on {fmtDateTime(r.createdAt)}</p>
            <div className="flex flex-wrap gap-2">
              {r.listing.status !== 'removed' && (
                <Button size="sm" variant="outline" className="text-destructive" onClick={() => ask({
                  title: `Remove "${r.listing.title}"?`,
                  description: 'Students stop seeing it at once; every open report on it is closed. Removal is final.',
                  confirmLabel: 'Remove listing',
                  run: async (reason) => { await post(`/api/admin/listings/${r.listing.id}/remove`, { reason }); toast.success('Listing removed.'); load(); },
                })}>Remove listing</Button>
              )}
              {r.employer.status === 'approved' && (
                <Button size="sm" variant="outline" className="text-destructive" onClick={() => ask({
                  title: `Suspend ${r.employer.name}?`,
                  description: 'Use this when the employer broke the employer terms. All its listings are removed and open reports on them are closed.',
                  confirmLabel: 'Suspend employer',
                  run: async (reason) => { await post(`/api/admin/employers/${r.employer.id}/suspend`, { reason }); toast.success('Employer suspended.'); load(); },
                })}>Suspend employer</Button>
              )}
              <Button size="sm" variant="outline" onClick={() => ask({
                title: 'Dismiss this report?',
                description: 'The report is closed and the listing is left as it is.',
                confirmLabel: 'Dismiss',
                optional: true,
                run: async (reason) => { await post(`/api/admin/reports/${r.id}/dismiss`, { reason }); toast.success('Report dismissed.'); load(); },
              })}>Dismiss</Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// ---------- Mentors (F10) ----------

interface AdminMentor { id: string; name: string; deptBatch: string; roleTitle: string; areas: string; email: string; agreedOn: string; visible: boolean }
interface MentorRequest {
  id: string; topic: string; message: string; createdAt: string; forwardedAt: string | null;
  mentorName: string; mentorEmail: string; studentName: string; studentEmail: string;
}

const EMPTY_MENTOR = { name: '', deptBatch: '', roleTitle: '', areas: '', email: '', agreedOn: '' };

function MentorsTab() {
  const mentors = useList<AdminMentor>('/api/admin/mentors', 'mentors');
  const requests = useList<MentorRequest>('/api/admin/mentor-requests', 'requests');
  const [form, setForm] = useState(EMPTY_MENTOR);
  const [editId, setEditId] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [removing, setRemoving] = useState<AdminMentor | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    try {
      if (editId) await put(`/api/admin/mentors/${editId}`, form);
      else await post('/api/admin/mentors', form);
      toast.success(editId ? 'Mentor updated.' : 'Mentor added.');
      setForm(EMPTY_MENTOR);
      setEditId(null);
      mentors.load();
    } catch (err) {
      setErrors(toFieldErrors(err));
    }
  };

  const fields: [keyof typeof EMPTY_MENTOR, string, string][] = [
    ['name', 'Name', 'text'], ['deptBatch', 'Department or batch', 'text'], ['roleTitle', 'Current role', 'text'],
    ['areas', 'Areas of help', 'text'], ['email', 'Email (never shown to students)', 'email'], ['agreedOn', 'Date the mentor agreed by email', 'date'],
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Session requests to forward</h2>
          <p className="text-sm text-muted-foreground">There is no email service in this release: send each request to the mentor from the team email, then mark it as forwarded.</p>
          <ListState items={requests.items} error={requests.error} empty="No session requests." />
          {requests.items?.map((r) => {
            const text = `Hirely mentor session request\n\nStudent: ${r.studentName}\nGIKI email: ${r.studentEmail}\nTopic: ${r.topic}\n\nMessage:\n${r.message}`;
            return (
              <Card key={r.id} className={r.forwardedAt ? 'opacity-70' : ''}>
                <CardContent className="space-y-2 pt-4 text-sm">
                  <p><span className="font-medium">To:</span> {r.mentorName} ({r.mentorEmail})</p>
                  <p><span className="font-medium">From:</span> {r.studentName} ({r.studentEmail}) on {fmtDateTime(r.createdAt)}</p>
                  <p><span className="font-medium">Topic:</span> {r.topic}</p>
                  <p className="whitespace-pre-wrap">{r.message}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(text).then(() => toast.success('Request copied.'))}>
                      <Copy className="mr-1 h-4 w-4" /> Copy text
                    </Button>
                    <Button size="sm" variant="outline" asChild>
                      <a href={`mailto:${r.mentorEmail}?subject=${encodeURIComponent(`Hirely session request: ${r.topic}`)}&body=${encodeURIComponent(text)}`}>Open in email app</a>
                    </Button>
                    {r.forwardedAt ? <Badge variant="secondary">Forwarded {fmtDate(r.forwardedAt)}</Badge> : (
                      <Button size="sm" onClick={async () => {
                        try { await post(`/api/admin/mentor-requests/${r.id}/forwarded`); toast.success('Marked as forwarded.'); requests.load(); } catch (err) { toast.error((err as Error).message); }
                      }}>Mark as forwarded</Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </section>
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Mentors</h2>
          <ListState items={mentors.items} error={mentors.error} empty="No mentors yet." />
          {mentors.items?.map((m) => (
            <Card key={m.id}>
              <CardContent className="flex flex-wrap items-start justify-between gap-3 pt-4 text-sm">
                <div>
                  <p className="font-semibold">{m.name} {!m.visible && <Badge variant="secondary">Hidden</Badge>}</p>
                  <p className="text-muted-foreground">{m.deptBatch} · {m.roleTitle}</p>
                  <p>{m.areas}</p>
                  <p className="text-muted-foreground">{m.email} · agreed {fmtDate(m.agreedOn)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => { setEditId(m.id); setForm({ name: m.name, deptBatch: m.deptBatch, roleTitle: m.roleTitle, areas: m.areas, email: m.email, agreedOn: m.agreedOn }); setErrors({}); }}>Edit</Button>
                  <Button size="sm" variant="outline" onClick={async () => {
                    try { await post(`/api/admin/mentors/${m.id}/visibility`, { visible: !m.visible }); toast.success(m.visible ? 'Mentor hidden.' : 'Mentor shown.'); mentors.load(); } catch (err) { toast.error((err as Error).message); }
                  }}>{m.visible ? 'Hide' : 'Show'}</Button>
                  <Button size="sm" variant="outline" className="text-destructive" onClick={() => setRemoving(m)}>Remove</Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </section>
      </div>
      <Card className="h-fit">
        <CardHeader>
          <CardTitle className="text-lg">{editId ? 'Edit mentor' : 'Add a mentor'}</CardTitle>
          <CardDescription>Add a mentor only after they agreed by email.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={save} className="space-y-3" noValidate>
            <FormError message={errors._form} />
            {fields.map(([k, label, type]) => (
              <div key={k} className="space-y-1">
                <Label htmlFor={`m-${k}`}>{label}</Label>
                {k === 'areas' ? (
                  <Textarea id={`m-${k}`} rows={2} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
                ) : (
                  <Input id={`m-${k}`} type={type} max={type === 'date' ? pktToday() : undefined} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
                )}
                <FieldError message={errors[k]} />
              </div>
            ))}
            <div className="flex gap-2">
              <Button type="submit">{editId ? 'Save' : 'Add mentor'}</Button>
              {editId && <Button type="button" variant="outline" onClick={() => { setEditId(null); setForm(EMPTY_MENTOR); setErrors({}); }}>Cancel</Button>}
            </div>
          </form>
        </CardContent>
      </Card>
      <ConfirmDialog
        open={Boolean(removing)}
        onOpenChange={(o) => !o && setRemoving(null)}
        title={`Remove ${removing?.name}?`}
        description="This deletes the mentor's entry, email address and the requests sent to them. Use it when a mentor asks to leave."
        confirmLabel="Remove mentor"
        onConfirm={async () => { await del(`/api/admin/mentors/${removing!.id}`); toast.success('Mentor removed.'); mentors.load(); requests.load(); }}
      />
    </div>
  );
}

// ---------- Discussions moderation (F11) ----------

interface PostReport { id: string; reason: string; createdAt: string; postId: string; isReply: boolean; threadId: string; threadTitle: string; body: string; authorName: string; reporterName: string }

function DiscussionsTab() {
  const { items, error, load } = useList<PostReport>('/api/admin/post-reports', 'reports');
  const [removing, setRemoving] = useState<PostReport | null>(null);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">Reported posts and replies</h2>
        <Button variant="outline" asChild><Link to="/community">Read the discussions</Link></Button>
      </div>
      <ListState items={items} error={error} empty="No reported posts." />
      {items?.map((r) => (
        <Card key={r.id}>
          <CardContent className="space-y-2 pt-4 text-sm">
            <p><span className="font-medium">{r.isReply ? 'Reply in' : 'Post'}:</span> <Link className="text-primary hover:underline" to={`/community/${r.threadId}`}>{r.threadTitle}</Link></p>
            <p className="whitespace-pre-wrap rounded-md bg-muted/50 p-3">{r.body}</p>
            <p className="text-muted-foreground">By {r.authorName} · reported by {r.reporterName} as "{r.reason}" on {fmtDateTime(r.createdAt)}</p>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="text-destructive" onClick={() => setRemoving(r)}>Remove</Button>
              <Button size="sm" variant="outline" onClick={async () => {
                try { await post(`/api/admin/post-reports/${r.id}/dismiss`); toast.success('Report dismissed.'); load(); } catch (err) { toast.error((err as Error).message); }
              }}>Dismiss</Button>
            </div>
          </CardContent>
        </Card>
      ))}
      <ConfirmDialog
        open={Boolean(removing)}
        onOpenChange={(o) => !o && setRemoving(null)}
        title="Remove this item?"
        description='Its text is replaced by "This post was removed by the administrator". This cannot be undone.'
        confirmLabel="Remove"
        onConfirm={async () => { await post(`/api/admin/post-reports/${removing!.id}/remove`); toast.success('Removed.'); load(); }}
      />
    </div>
  );
}

// ---------- Password reset links ----------

function ResetLinkTab() {
  const [email, setEmail] = useState('');
  const [link, setLink] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const make = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setLink('');
    try {
      const { path } = await post<{ path: string }>('/api/admin/reset-link', { email });
      setLink(`${window.location.origin}${path}`);
      toast.success('Reset link made. It works once, for 30 minutes.');
    } catch (err) {
      setErrors(toFieldErrors(err));
    }
  };
  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>Make a password reset link</CardTitle>
        <CardDescription>
          Use this when a user writes to the team email from their account's address. Send the link to that address only.
          It works once and stops working after 30 minutes; a new link cancels older ones.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={make} className="flex flex-col gap-2 sm:flex-row sm:items-end" noValidate>
          <div className="flex-1 space-y-1">
            <Label htmlFor="reset-email">Account email</Label>
            <Input id="reset-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <Button type="submit">Make link</Button>
        </form>
        <FieldError message={errors.email || errors._form} />
        {link && (
          <div className="space-y-2">
            <Input readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Reset link" />
            <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(link).then(() => toast.success('Link copied.'))}>
              <Copy className="mr-1 h-4 w-4" /> Copy link
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ---------- Action log (REQ-F2-9, F8-9) ----------

interface Action { id: string; action: string; targetType: string; targetId: string; reason: string | null; createdAt: string; adminName: string }

function LogTab() {
  const { items, error } = useList<Action>('/api/admin/actions', 'actions');
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-semibold">Administrator action log (latest 200)</h2>
      <ListState items={items} error={error} empty="No actions yet." />
      {items && items.length > 0 && (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50">
              <tr><th className="p-2">When</th><th className="p-2">Who</th><th className="p-2">Action</th><th className="p-2">Target</th><th className="p-2">Reason</th></tr>
            </thead>
            <tbody>
              {items.map((a) => (
                <tr key={a.id} className="border-t align-top">
                  <td className="whitespace-nowrap p-2">{fmtDateTime(a.createdAt)}</td>
                  <td className="p-2">{a.adminName}</td>
                  <td className="p-2">{a.action.replace(/_/g, ' ')}</td>
                  <td className="p-2 font-mono text-xs">{a.targetType} {a.targetId?.slice(0, 8)}</td>
                  <td className="p-2">{a.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function AdminPage() {
  const [action, setAction] = useState<ReasonAction | null>(null);
  return (
    <div>
      <PageHeader title="Review queues" subtitle="Verify employers and listings, handle reports and moderate the community." />
      <div className="container mx-auto px-4 py-8">
        <Tabs defaultValue="employers" className="space-y-6">
          <TabsList className="flex h-auto flex-wrap">
            <TabsTrigger value="employers">Employers</TabsTrigger>
            <TabsTrigger value="listings">Listings</TabsTrigger>
            <TabsTrigger value="reports">Reports</TabsTrigger>
            <TabsTrigger value="mentors">Mentors</TabsTrigger>
            <TabsTrigger value="discussions">Discussions</TabsTrigger>
            <TabsTrigger value="reset">Password resets</TabsTrigger>
            <TabsTrigger value="log">Action log</TabsTrigger>
          </TabsList>
          <TabsContent value="employers"><EmployersTab ask={setAction} /></TabsContent>
          <TabsContent value="listings"><ListingsTab ask={setAction} /></TabsContent>
          <TabsContent value="reports"><ReportsTab ask={setAction} /></TabsContent>
          <TabsContent value="mentors"><MentorsTab /></TabsContent>
          <TabsContent value="discussions"><DiscussionsTab /></TabsContent>
          <TabsContent value="reset"><ResetLinkTab /></TabsContent>
          <TabsContent value="log"><LogTab /></TabsContent>
        </Tabs>
      </div>
      <ReasonDialog
        open={Boolean(action)}
        onOpenChange={(o) => !o && setAction(null)}
        title={action?.title || ''}
        description={action?.description}
        confirmLabel={action?.confirmLabel || 'Confirm'}
        optional={action?.optional}
        onConfirm={async (reason) => { await action!.run(reason); }}
      />
    </div>
  );
}
