import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { X } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Separator } from '../components/ui/separator';
import { Alert, AlertDescription } from '../components/ui/alert';
import { FloatingSupportButton } from '../components/FloatingSupportButton';
import hirelyLogo from '../../assets/hirely-logo.svg';

export function Login() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Basic validation
    if (!formData.email || !formData.password) {
      setError('Please fill in all fields');
      return;
    }

    // Mock login - in a real app this would authenticate with a backend
    console.log('Login submitted:', formData);
    const emailName = formData.email.split('@')[0] || 'Hirely User';
    const displayName = emailName
      .split(/[._-]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ') || 'Hirely User';

    localStorage.setItem('hirely-auth', 'true');
    localStorage.setItem('hirely-user-name', displayName);
    localStorage.setItem('hirely-user-email', formData.email);
    window.dispatchEvent(new Event('hirely-auth-change'));

    // Redirect to home page (Find Jobs)
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,var(--secondary),var(--background)_48%,var(--accent)_135%)] dark:bg-[radial-gradient(circle_at_top,var(--secondary),var(--background)_52%,var(--accent)_150%)] flex items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md relative">
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-4 top-4"
          onClick={() => navigate('/')}
        >
          <X className="w-5 h-5" />
        </Button>

        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <span className="rounded-xl bg-white/95 px-3 py-2 shadow-sm dark:bg-white">
              <img src={hirelyLogo} alt="Hirely" className="h-20 w-56 object-contain" />
            </span>
          </div>
          <CardTitle className="text-2xl">Welcome Back</CardTitle>
          <CardDescription>
            Log in to your Hirely account
          </CardDescription>
        </CardHeader>

        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="your@email.com"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <a href="#" className="text-sm text-primary hover:underline">
                  Forgot?
                </a>
              </div>
              <Input
                id="password"
                type="password"
                required
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="••••••••"
              />
            </div>

            <Button type="submit" className="w-full" size="lg">
              Log In
            </Button>
          </form>

          <Separator className="my-6" />

          <div className="text-center text-sm text-muted-foreground">
            Don't have an account?{' '}
            <Link to="/signup" className="text-primary hover:underline font-medium">
              Sign up
            </Link>
          </div>
        </CardContent>
      </Card>
      <FloatingSupportButton />
    </div>
  );
}
