import { useEffect, useState } from 'react';
import { GraduationCap } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { CharCount, EmptyState, FieldError, FormError, PageHeader, PageSpinner } from '../../components/common';
import { FieldErrors, get, post, toFieldErrors } from '../../lib/api';

interface Mentor { id: string; name: string; deptBatch: string; roleTitle: string; areas: string }

// F10: students see name, department or batch, current role and areas of help; never the email.
export function Mentors() {
  const [mentors, setMentors] = useState<Mentor[] | null>(null);
  const [error, setError] = useState('');
  const [target, setTarget] = useState<Mentor | null>(null);
  const [topic, setTopic] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    get<{ mentors: Mentor[] }>('/api/mentors').then((d) => setMentors(d.mentors)).catch((e) => setError(e.message));
  }, []);

  const open = (m: Mentor) => {
    setTarget(m);
    setTopic('');
    setMessage('');
    setErrors({});
  };

  const send = async () => {
    if (!target) return;
    const errs: FieldErrors = {};
    if (topic.trim().length < 5 || topic.trim().length > 100) errs.topic = 'The topic must be 5 to 100 characters long.';
    if (message.trim().length < 10 || message.trim().length > 500) errs.message = 'The message must be 10 to 500 characters long.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      await post(`/api/mentors/${target.id}/request`, { topic, message });
      toast.success(`Request sent. The Hirely team will pass it to ${target.name}, who will reply to your GIKI email.`);
      setTarget(null);
    } catch (err) {
      setErrors(toFieldErrors(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader title="Mentors" subtitle="Senior students and alumni who agreed to help. Ask one for a session." />
      <div className="container mx-auto px-4 py-8">
        {error && <FieldError message={error} />}
        {!mentors && !error && <PageSpinner />}
        {mentors && mentors.length === 0 && <EmptyState title="No mentors are listed yet" />}
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {mentors?.map((m) => (
            <Card key={m.id} className="flex flex-col">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary">
                    <GraduationCap className="h-6 w-6 text-primary" aria-hidden="true" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">{m.name}</CardTitle>
                    <CardDescription>{m.deptBatch}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-3 text-sm">
                <p><span className="font-medium">Current role:</span> {m.roleTitle}</p>
                <p className="flex-1"><span className="font-medium">Helps with:</span> {m.areas}</p>
                <Button onClick={() => open(m)}>Request a session</Button>
              </CardContent>
            </Card>
          ))}
        </div>
        <p className="mt-6 text-sm text-muted-foreground">
          Each mentor takes at most 3 requests a week, and you can ask the same mentor once a week. The mentor gets your
          name and GIKI email with your request and replies to you directly.
        </p>
      </div>

      <Dialog open={Boolean(target)} onOpenChange={(o) => !o && setTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ask {target?.name} for a session</DialogTitle>
            <DialogDescription>The mentor receives your name, GIKI email, topic and message.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <FormError message={errors._form} />
            <div className="space-y-1.5">
              <Label htmlFor="topic">Topic</Label>
              <Input id="topic" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="For example: CV review for internships" />
              <CharCount value={topic} max={100} min={5} />
              <FieldError message={errors.topic} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="message">Message</Label>
              <Textarea id="message" rows={5} value={message} onChange={(e) => setMessage(e.target.value)} />
              <CharCount value={message} max={500} min={10} />
              <FieldError message={errors.message} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTarget(null)} disabled={busy}>Cancel</Button>
            <Button onClick={send} disabled={busy}>Send request</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
