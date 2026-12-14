import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Briefcase, Calendar, CheckCircle, Clock, ExternalLink, Flag, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Separator } from '../../components/ui/separator';
import { CharCount, EmptyState, FieldError, FormError, PageSpinner, SafetyNote, VerifiedBadge } from '../../components/common';
import { ReportDialog } from '../../components/ReportDialog';
import { ApiError, FieldErrors, api, get, toFieldErrors } from '../../lib/api';
import { LEVEL_HELP, LEVEL_LABELS, fmtDate } from '../../lib/format';

interface ListingDetail {
  id: string;
  title: string;
  description: string;
  weeklyHours: number;
  level: string;
  deadline: string;
  approvedAt: string;
  skills: { id: number; name: string }[];
  employer: { name: string; description: string; website: string };
}

function useListing(id?: string) {
  const [state, setState] = useState<{ listing?: ListingDetail; applicationId?: string | null; reported?: boolean; error?: string }>({});
  const load = () => {
    get(`/api/listings/${id}`)
      .then((d) => setState({ listing: d.listing, applicationId: d.applicationId, reported: d.reported }))
      .catch((err) => setState({ error: err.message }));
  };
  useEffect(load, [id]);
  return { ...state, reload: load };
}

function NotAvailable({ message }: { message: string }) {
  return (
    <div className="container mx-auto max-w-2xl px-4 py-16">
      <EmptyState title={message}>
        <Button asChild><Link to="/jobs">Back to listings</Link></Button>
      </EmptyState>
    </div>
  );
}

// REQ-F4-8: every field, the employer's details, the verified badge, the safety note, Apply and Report.
export function ListingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { listing, applicationId, reported, error, reload } = useListing(id);
  const [reportOpen, setReportOpen] = useState(false);

  if (error) return <NotAvailable message={error} />;
  if (!listing) return <PageSpinner />;

  return (
    <div className="container mx-auto px-4 py-8">
      <Button variant="ghost" className="mb-4" onClick={() => navigate(-1)}>
        <ArrowLeft className="mr-2 h-4 w-4" /> Back
      </Button>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-3xl font-bold">{listing.title}</h1>
                <p className="mt-1 text-lg text-muted-foreground">{listing.employer.name}</p>
              </div>
              <VerifiedBadge />
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-3 rounded-lg bg-muted p-4 text-sm sm:grid-cols-3">
              <p className="flex items-center gap-2"><Clock className="h-4 w-4" aria-hidden="true" /> {listing.weeklyHours} hours a week</p>
              <p className="flex items-center gap-2" title={LEVEL_HELP[listing.level]}><Briefcase className="h-4 w-4" aria-hidden="true" /> {LEVEL_LABELS[listing.level]}</p>
              <p className="flex items-center gap-2"><Calendar className="h-4 w-4" aria-hidden="true" /> Apply by {fmtDate(listing.deadline)}</p>
            </div>
            <p className="text-sm text-muted-foreground">
              Experience level: <strong>{LEVEL_LABELS[listing.level]}</strong> ({LEVEL_HELP[listing.level].toLowerCase()}).
              Applications close at 23:59 PKT on {fmtDate(listing.deadline)}. Approved on {fmtDate(listing.approvedAt)}.
            </p>
            <div>
              <h2 className="mb-2 text-xl font-semibold">Skills</h2>
              <div className="flex flex-wrap gap-2">
                {listing.skills.map((s) => <Badge key={s.id} variant="secondary">{s.name}</Badge>)}
              </div>
            </div>
            <Separator />
            <div>
              <h2 className="mb-2 text-xl font-semibold">About the work</h2>
              <p className="whitespace-pre-wrap leading-relaxed">{listing.description}</p>
            </div>
            <Separator />
            <div>
              <h2 className="mb-2 text-xl font-semibold">About {listing.employer.name}</h2>
              <p className="mb-2 whitespace-pre-wrap text-muted-foreground">{listing.employer.description}</p>
              <a href={listing.employer.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                {listing.employer.website} <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <p className="mt-1 text-xs text-muted-foreground">Website checked by the administrator.</p>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Apply</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {applicationId ? (
                <>
                  <p className="flex items-center gap-2 text-sm"><CheckCircle className="h-4 w-4 text-primary" /> You have applied to this listing.</p>
                  <Button asChild className="w-full"><Link to={`/tracker#app-${applicationId}`}>View your application</Link></Button>
                </>
              ) : (
                <>
                  <p className="text-sm text-muted-foreground">Send your CV as a PDF under 2 MB, with a short note if you like.</p>
                  <Button asChild className="w-full" size="lg"><Link to={`/jobs/${listing.id}/apply`}>Apply</Link></Button>
                </>
              )}
              <Button variant="outline" className="w-full" disabled={reported} onClick={() => setReportOpen(true)}>
                <Flag className="mr-2 h-4 w-4" aria-hidden="true" /> {reported ? 'You reported this listing' : 'Report'}
              </Button>
            </CardContent>
          </Card>
          <SafetyNote />
        </div>
      </div>
      <ReportDialog open={reportOpen} onOpenChange={setReportOpen} kind="listing" targetId={listing.id} onDone={reload} />
    </div>
  );
}

const MAX_CV = 2097152;

// F5 Applying: one PDF CV under 2 MB and an optional note of up to 500 characters.
export function ApplyPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { listing, applicationId, error } = useListing(id);
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ applicationId: string } | null>(null);
  const [existing, setExisting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  if (error) return <NotAvailable message={error} />;
  if (!listing) return <PageSpinner />;

  if (done) {
    return (
      <div className="container mx-auto flex max-w-lg justify-center px-4 py-16">
        <Card className="w-full text-center">
          <CardContent className="space-y-4 pt-8">
            <CheckCircle className="mx-auto h-14 w-14 text-primary" aria-hidden="true" />
            <h1 className="text-2xl font-bold">Application sent</h1>
            <p className="text-muted-foreground">
              Your application for <strong>{listing.title}</strong> at {listing.employer.name} was sent. It is already in your tracker.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Button asChild><Link to={`/tracker#app-${done.applicationId}`}>Open my applications</Link></Button>
              <Button variant="outline" asChild><Link to="/jobs">Find more work</Link></Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (applicationId || existing) {
    return (
      <div className="container mx-auto max-w-2xl px-4 py-16">
        <EmptyState title="You have already applied to this listing">
          <Button asChild><Link to={applicationId ? `/tracker#app-${applicationId}` : '/tracker'}>See it in your tracker</Link></Button>
        </EmptyState>
      </div>
    );
  }

  const pick = (f: File | null) => {
    setErrors({});
    if (f && (f.size >= MAX_CV || !(f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')))) {
      setErrors({ cv: 'Please upload your CV as a PDF file smaller than 2 MB.' });
      setFile(null);
      if (fileInput.current) fileInput.current.value = '';
      return;
    }
    setFile(f);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: FieldErrors = {};
    if (!file) errs.cv = 'Please upload your CV as a PDF file smaller than 2 MB.';
    if (note.trim().length > 500) errs.note = 'The note can be at most 500 characters.';
    setErrors(errs);
    if (Object.keys(errs).length || !file) return;
    const form = new FormData();
    form.append('note', note);
    form.append('cv', file);
    setBusy(true);
    try {
      const res = await api<{ applicationId: string }>('POST', `/api/listings/${listing.id}/apply`, form);
      toast.success(`Application sent for ${listing.title}.`);
      setDone({ applicationId: res.applicationId });
    } catch (err) {
      if (err instanceof ApiError && err.code === 'ALREADY_APPLIED') setExisting(true);
      else setErrors(toFieldErrors(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <Button variant="ghost" className="mb-4" onClick={() => navigate(-1)}>
        <ArrowLeft className="mr-2 h-4 w-4" /> Back
      </Button>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Apply for {listing.title}</CardTitle>
          <CardDescription>{listing.employer.name} · apply by {fmtDate(listing.deadline)}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-6" noValidate>
            <FormError message={errors._form} />
            <div className="space-y-2">
              <Label htmlFor="cv">Your CV (required)</Label>
              <label
                htmlFor="cv"
                className={`block cursor-pointer rounded-lg border-2 border-dashed p-6 text-center transition-colors focus-within:border-primary hover:border-primary ${errors.cv ? 'border-destructive bg-destructive/10' : 'border-border'}`}
              >
                <Upload className="mx-auto mb-2 h-8 w-8 text-muted-foreground" aria-hidden="true" />
                <span className="text-primary">Choose a PDF file</span>
                <span className="block text-sm text-muted-foreground">PDF only, smaller than 2 MB</span>
                {file && <span className="mt-2 block text-sm font-medium">Selected: {file.name}</span>}
                <input
                  ref={fileInput}
                  id="cv"
                  type="file"
                  accept="application/pdf,.pdf"
                  className="sr-only"
                  onChange={(e) => pick(e.target.files?.[0] || null)}
                />
              </label>
              <FieldError message={errors.cv} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="note">Note to the employer (optional)</Label>
              <Textarea id="note" rows={5} value={note} onChange={(e) => setNote(e.target.value)} placeholder="A few lines on why you are a good fit." />
              <CharCount value={note} max={500} />
              <FieldError message={errors.note} />
            </div>
            <p className="text-xs text-muted-foreground">
              Only you and this employer can open your CV. An application cannot be withdrawn or changed after you send it.
            </p>
            <div className="flex gap-3">
              <Button type="submit" size="lg" className="flex-1" disabled={busy}>{busy ? 'Sending…' : 'Send application'}</Button>
              <Button type="button" variant="outline" size="lg" onClick={() => navigate(-1)}>Cancel</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
