import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Flag, MessageSquare, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { CharCount, ConfirmDialog, EmptyState, FieldError, FormError, PageHeader, PageSpinner, Pager } from '../../components/common';
import { ReportDialog } from '../../components/ReportDialog';
import { useAuth } from '../../contexts/AuthContext';
import { FieldErrors, del, get, post, toFieldErrors } from '../../lib/api';
import { fmtDate } from '../../lib/format';

interface Post {
  id: string;
  title: string | null;
  body: string;
  removed: boolean;
  authorName: string;
  createdAt: string;
  replyCount?: number;
  mine: boolean;
  reported: boolean;
}

function PostActions({ post: p, onChanged, afterDelete }: { post: Post; onChanged: () => void; afterDelete?: () => void }) {
  const { user } = useAuth();
  const [confirm, setConfirm] = useState(false);
  const [report, setReport] = useState(false);
  if (user?.role !== 'student' || p.removed) return null;
  return (
    <div className="flex gap-2">
      {p.mine ? (
        <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setConfirm(true)}>
          <Trash2 className="mr-1 h-4 w-4" /> Delete
        </Button>
      ) : (
        <Button variant="ghost" size="sm" disabled={p.reported} onClick={() => setReport(true)}>
          <Flag className="mr-1 h-4 w-4" /> {p.reported ? 'Reported' : 'Report'}
        </Button>
      )}
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={p.title ? 'Delete this post?' : 'Delete this reply?'}
        description={p.title ? 'The post and all replies to it will disappear. This cannot be undone.' : 'Your reply will disappear. This cannot be undone.'}
        confirmLabel="Delete"
        onConfirm={async () => {
          await del(`/api/posts/${p.id}`);
          toast.success('Deleted.');
          if (afterDelete) afterDelete();
          else onChanged();
        }}
      />
      <ReportDialog open={report} onOpenChange={setReport} kind="post" targetId={p.id} onDone={onChanged} />
    </div>
  );
}

// F11: students read all posts (newest first, 20 a page), post questions and reply.
export function Community() {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ posts: Post[]; page: number; pages: number } | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  const load = () => {
    get(`/api/posts?page=${page}`).then(setData).catch((e) => setErrors({ _form: e.message }));
  };
  useEffect(load, [page]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      await post('/api/posts', { title, body });
      setTitle('');
      setBody('');
      toast.success('Your post is up.');
      if (page !== 1) setPage(1);
      else load();
    } catch (err) {
      setErrors(toFieldErrors(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader title="Discussions" subtitle="Ask questions and share your experience with remote work." />
      <div className="container mx-auto grid gap-6 px-4 py-8 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {!data ? <PageSpinner /> : data.posts.length === 0 ? (
            <EmptyState title="No posts yet" />
          ) : (
            data.posts.map((p) => (
              <Card key={p.id}>
                <CardHeader className="pb-2">
                  <Link to={`/community/${p.id}`} className="hover:text-primary">
                    <CardTitle className="text-lg">{p.title}</CardTitle>
                  </Link>
                  <p className="text-xs text-muted-foreground">{p.authorName} · {fmtDate(p.createdAt)}</p>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <p className={`line-clamp-3 whitespace-pre-wrap ${p.removed ? 'italic text-muted-foreground' : ''}`}>{p.body}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link to={`/community/${p.id}`} className="inline-flex items-center gap-1 text-primary hover:underline">
                      <MessageSquare className="h-4 w-4" aria-hidden="true" /> {p.replyCount} {p.replyCount === 1 ? 'reply' : 'replies'}
                    </Link>
                    <PostActions post={p} onChanged={load} />
                  </div>
                </CardContent>
              </Card>
            ))
          )}
          {data && <Pager page={data.page} pages={data.pages} onPage={setPage} />}
        </div>
        {user?.role === 'student' ? (
          <Card className="h-fit">
            <CardHeader><CardTitle className="text-lg">Ask a question</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={submit} className="space-y-3" noValidate>
                <FormError message={errors._form} />
                <div className="space-y-1.5">
                  <Label htmlFor="post-title">Title</Label>
                  <Input id="post-title" value={title} onChange={(e) => setTitle(e.target.value)} />
                  <CharCount value={title} max={100} min={5} />
                  <FieldError message={errors.title} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="post-body">Your question or experience</Label>
                  <Textarea id="post-body" rows={6} value={body} onChange={(e) => setBody(e.target.value)} />
                  <CharCount value={body} max={2000} min={10} />
                  <FieldError message={errors.body} />
                </div>
                <Button type="submit" className="w-full" disabled={busy}>Post</Button>
              </form>
            </CardContent>
          </Card>
        ) : (
          <Card className="h-fit">
            <CardContent className="pt-6 text-sm text-muted-foreground">
              Administrators can read the discussions to moderate them. Reported items are handled on the Review queues page.
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

export function Thread() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [data, setData] = useState<{ post: Post; replies: Post[] } | null>(null);
  const [error, setError] = useState('');
  const [reply, setReply] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  const load = () => {
    get(`/api/posts/${id}`).then(setData).catch((e) => setError(e.message));
  };
  useEffect(load, [id]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      await post(`/api/posts/${id}/replies`, { body: reply });
      setReply('');
      toast.success('Reply posted.');
      load();
    } catch (err) {
      setErrors(toFieldErrors(err));
    } finally {
      setBusy(false);
    }
  };

  if (error) return <div className="container mx-auto max-w-2xl px-4 py-16"><EmptyState title="This post is not available"><Button asChild><Link to="/community">Back to discussions</Link></Button></EmptyState></div>;
  if (!data) return <PageSpinner />;
  const { post: p, replies } = data;

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <Button variant="ghost" className="mb-4" onClick={() => navigate('/community')}>
        <ArrowLeft className="mr-2 h-4 w-4" /> All discussions
      </Button>
      <Card className="mb-6">
        <CardHeader className="pb-2">
          <CardTitle className="text-2xl">{p.title}</CardTitle>
          <p className="text-xs text-muted-foreground">{p.authorName} · {fmtDate(p.createdAt)}</p>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className={`whitespace-pre-wrap ${p.removed ? 'italic text-muted-foreground' : ''}`}>{p.body}</p>
          <PostActions post={p} onChanged={load} afterDelete={() => navigate('/community')} />
        </CardContent>
      </Card>

      <h2 className="mb-3 text-lg font-semibold">{replies.length} {replies.length === 1 ? 'reply' : 'replies'}</h2>
      <div className="mb-6 space-y-3">
        {replies.map((r) => (
          <Card key={r.id}>
            <CardContent className="space-y-2 pt-4 text-sm">
              <p className="text-xs text-muted-foreground">{r.authorName} · {fmtDate(r.createdAt)}</p>
              <p className={`whitespace-pre-wrap ${r.removed ? 'italic text-muted-foreground' : ''}`}>{r.body}</p>
              <PostActions post={r} onChanged={load} />
            </CardContent>
          </Card>
        ))}
      </div>

      {user?.role === 'student' && !p.removed && (
        <form onSubmit={send} className="space-y-2" noValidate>
          <Label htmlFor="reply">Your reply</Label>
          <Textarea id="reply" rows={4} value={reply} onChange={(e) => setReply(e.target.value)} />
          <CharCount value={reply} max={1000} min={1} />
          <FieldError message={errors.body || errors._form} />
          <Button type="submit" disabled={busy}>Reply</Button>
        </form>
      )}
    </div>
  );
}
