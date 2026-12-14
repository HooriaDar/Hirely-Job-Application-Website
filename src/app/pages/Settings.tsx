import { useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Checkbox } from '../components/ui/checkbox';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { FieldError, FormError, PageHeader } from '../components/common';
import { useAuth, User } from '../contexts/AuthContext';
import { FieldErrors, patch, post, toFieldErrors } from '../lib/api';

function NameCard() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.fullName || '');
  const [errors, setErrors] = useState<FieldErrors>({});
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    try {
      const { user: updated } = await patch<{ user: User }>('/api/account/name', { name });
      setUser(updated);
      toast.success('Your name was saved.');
    } catch (err) {
      setErrors(toFieldErrors(err, 'name'));
    }
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>Your name</CardTitle>
        <CardDescription>Employers see this name on your applications.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={save} className="space-y-3" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="name">Full name</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
            <FieldError message={errors.name} />
          </div>
          <Button type="submit">Save name</Button>
        </form>
      </CardContent>
    </Card>
  );
}

function PasswordCard() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const min = user?.role === 'admin' ? 12 : 8;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.newPassword !== f.confirm) {
      setErrors({ confirm: 'The two passwords do not match.' });
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await post('/api/account/password', { currentPassword: f.currentPassword, newPassword: f.newPassword });
      setUser(null);
      toast.success('Password changed. Every session was ended, so please log in again.');
      navigate('/login', { replace: true });
    } catch (err) {
      setErrors(toFieldErrors(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Change password</CardTitle>
        <CardDescription>Changing your password logs you out everywhere.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={save} className="space-y-3" noValidate>
          <FormError message={errors._form} />
          <div className="space-y-1.5">
            <Label htmlFor="currentPassword">Current password</Label>
            <Input id="currentPassword" type="password" autoComplete="current-password" value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} />
            <FieldError message={errors.currentPassword} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="newPassword">New password</Label>
            <Input id="newPassword" type="password" autoComplete="new-password" value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} />
            <p className="text-xs text-muted-foreground">{min} to 64 characters</p>
            <FieldError message={errors.newPassword} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword">Confirm new password</Label>
            <Input id="confirmPassword" type="password" autoComplete="new-password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} />
            <FieldError message={errors.confirm} />
          </div>
          <Button type="submit" disabled={busy}>Change password</Button>
        </form>
      </CardContent>
    </Card>
  );
}

// REQ-F7-8: delete my account, after the password and a confirmation.
function DeleteCard() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [pw, setPw] = useState('');
  const [sure, setSure] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  const remove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sure) {
      setErrors({ confirm: 'Please tick the box to confirm.' });
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await post('/api/account/delete', { password: pw, confirm: true });
      setUser(null);
      toast.success('Your account was deleted.');
      navigate('/', { replace: true });
    } catch (err) {
      setErrors(toFieldErrors(err));
    } finally {
      setBusy(false);
    }
  };

  const what = user?.role === 'student'
    ? 'your account, applications, CVs, mentor requests and discussion posts'
    : 'your account and organization details. Your listings stop showing, and students who applied see "Listing no longer available"';

  return (
    <Card className="border-destructive/40">
      <CardHeader>
        <CardTitle className="text-destructive">Delete my account</CardTitle>
        <CardDescription>This removes {what}. It cannot be undone.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={remove} className="space-y-3" noValidate>
          <FormError message={errors._form} />
          <div className="space-y-1.5">
            <Label htmlFor="deletePassword">Your password</Label>
            <Input id="deletePassword" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
            <FieldError message={errors.password} />
          </div>
          <div className="flex items-start gap-2">
            <Checkbox id="deleteSure" checked={sure} onCheckedChange={(v) => setSure(v === true)} className="mt-0.5" />
            <Label htmlFor="deleteSure" className="text-sm font-normal">I understand that my account and data will be deleted for good.</Label>
          </div>
          <FieldError message={errors.confirm} />
          <Button type="submit" variant="destructive" disabled={busy}>Delete my account</Button>
        </form>
      </CardContent>
    </Card>
  );
}

export function Settings() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <div>
      <PageHeader title="Settings" subtitle={`${user.email} · ${user.role === 'admin' ? 'Administrator' : user.role === 'employer' ? 'Employer' : 'Student'}`} />
      <div className="container mx-auto max-w-2xl space-y-6 px-4 py-8">
        {user.role !== 'admin' && <NameCard />}
        <PasswordCard />
        {user.role !== 'admin' && <DeleteCard />}
      </div>
    </div>
  );
}
