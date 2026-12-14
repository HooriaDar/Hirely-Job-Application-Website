import { Link, NavLink, useNavigate } from 'react-router';
import { HelpCircle, LogOut, Moon, Sun } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from './ui/button';
import { useTheme } from '../contexts/ThemeContext';
import { homeFor, useAuth } from '../contexts/AuthContext';
import hirelyLogo from '../../assets/hirely-logo.svg';

type NavItem = { to: string; label: string; id?: string };

// UI-1: the Hirely name, the user's name, a Log out button and links to that role's own pages only.
function linksFor(role: string | undefined, employerApproved: boolean): NavItem[] {
  switch (role) {
    case 'student':
      return [
        { to: '/jobs', label: 'Find work' },
        { to: '/tracker', label: 'My applications', id: 'nav-tracker' },
        { to: '/mentors', label: 'Mentors' },
        { to: '/community', label: 'Discussions' },
        { to: '/settings', label: 'Settings' },
      ];
    case 'employer':
      return [
        ...(employerApproved ? [{ to: '/employer/listings', label: 'My listings' }] : []),
        { to: '/employer/status', label: 'Account status' },
        { to: '/settings', label: 'Settings' },
      ];
    case 'admin':
      return [
        { to: '/admin', label: 'Review queues' },
        { to: '/community', label: 'Discussions' },
        { to: '/settings', label: 'Settings' },
      ];
    default:
      return [];
  }
}

export function Header() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const links = user && !user.needsPrivacy ? linksFor(user.role, user.employer?.status === 'approved') : [];

  const handleLogout = async () => {
    await logout();
    toast.success('You have logged out.');
    navigate('/', { replace: true });
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-md px-2 py-1 transition-colors hover:text-primary ${isActive ? 'font-medium text-primary' : 'text-muted-foreground'}`;

  return (
    <header className="sticky top-0 z-50 border-b bg-card shadow-sm">
      <div className="container mx-auto flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link to={homeFor(user)} className="flex items-center gap-2" aria-label="Hirely home">
          <span className="rounded-xl bg-white/95 px-2 py-1 shadow-sm dark:bg-white">
            <img src={hirelyLogo} alt="Hirely" className="h-11 w-40 object-contain object-left" />
          </span>
        </Link>

        {links.length > 0 && (
          <nav className="flex flex-wrap items-center gap-1 text-sm md:gap-3" aria-label="Main">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} id={l.id} className={linkClass} end={l.to === '/admin'}>
                {l.label}
              </NavLink>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-2">
          <NavLink to="/help" className={linkClass}>
            <span className="inline-flex items-center gap-1 text-sm">
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
              Help
            </span>
          </NavLink>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          >
            {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
          </Button>
          {user ? (
            <>
              <span className="hidden text-right text-sm leading-tight sm:block">
                <span className="block font-medium">{user.fullName}</span>
                <span className="block text-xs capitalize text-muted-foreground">{user.role}</span>
              </span>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                <LogOut className="mr-1 h-4 w-4" aria-hidden="true" />
                Log out
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/login">Log in</Link>
              </Button>
              <Button size="sm" asChild>
                <Link to="/signup">Sign up</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
