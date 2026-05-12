import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Bookmark, ClipboardList, LogOut, Moon, Settings, Sun } from 'lucide-react';
import { Button } from './ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { useTheme } from '../contexts/ThemeContext';
import hirelyLogo from '../../assets/hirely-logo.svg';

export function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userName, setUserName] = useState('User');

  const syncAuthState = () => {
    setIsLoggedIn(localStorage.getItem('hirely-auth') === 'true');
    setUserName(localStorage.getItem('hirely-user-name') || 'User');
  };

  useEffect(() => {
    syncAuthState();
    window.addEventListener('hirely-auth-change', syncAuthState);
    return () => window.removeEventListener('hirely-auth-change', syncAuthState);
  }, [location.pathname]);

  const handleLogout = () => {
    localStorage.removeItem('hirely-auth');
    setIsLoggedIn(false);
    setUserName('User');
    navigate('/');
  };

  const initials = userName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'HU';

  return (
    <header className="border-b bg-card sticky top-0 z-50 shadow-sm">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <span className="rounded-xl bg-white/95 px-2 py-1 shadow-sm dark:bg-white">
              <img src={hirelyLogo} alt="Hirely" className="h-14 w-48 object-contain object-left" />
            </span>
            <span className="sr-only">Hirely</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            <Link
              to="/"
              className={`hover:text-primary transition-colors ${location.pathname === '/' ? 'text-primary font-medium' : 'text-muted-foreground'}`}
            >
              Find Jobs
            </Link>
            <Link
              to="/tracker"
              className={`hover:text-primary transition-colors ${location.pathname === '/tracker' ? 'text-primary font-medium' : 'text-muted-foreground'}`}
            >
              My Applications
            </Link>
            <Link
              to="/saved"
              className={`hover:text-primary transition-colors ${location.pathname === '/saved' ? 'text-primary font-medium' : 'text-muted-foreground'}`}
            >
              Saved Jobs
            </Link>
            <Link
              to="/mentorship"
              className={`hover:text-primary transition-colors ${location.pathname === '/mentorship' ? 'text-primary font-medium' : 'text-muted-foreground'}`}
            >
              Mentorship
            </Link>
            <Link
              to="/community"
              className={`hover:text-primary transition-colors ${location.pathname === '/community' ? 'text-primary font-medium' : 'text-muted-foreground'}`}
            >
              Community
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            {isLoggedIn && (
              <Button
                asChild
                className={`hidden sm:inline-flex rounded-xl shadow-sm ${
                  location.pathname === '/tracker' ? '' : 'bg-primary text-primary-foreground hover:bg-primary/90'
                }`}
              >
                <Link to="/tracker">
                  <ClipboardList className="w-4 h-4 mr-2" />
                  My Applications
                </Link>
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            >
              {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </Button>
            {isLoggedIn ? (
              <>
                <div className="hidden lg:block text-right leading-tight">
                  <p className="text-sm font-medium">Hello, {userName}</p>
                  <p className="text-xs text-muted-foreground">Active now</p>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      className="relative flex h-11 w-11 items-center justify-center rounded-full bg-secondary text-secondary-foreground shadow-sm outline-none ring-offset-background transition hover:ring-2 hover:ring-ring focus-visible:ring-2 focus-visible:ring-ring"
                      aria-label="Open account menu"
                    >
                      <span className="text-sm font-semibold">{initials}</span>
                      <span
                        className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-card bg-accent"
                        aria-label="Active"
                        title="Active"
                      />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56 rounded-xl p-2 shadow-lg">
                    <DropdownMenuLabel className="px-2 py-2">
                      <p className="text-sm">Hello, {userName}</p>
                      <p className="text-xs font-normal text-muted-foreground">Signed in</p>
                    </DropdownMenuLabel>
                    <DropdownMenuItem className="rounded-lg" asChild>
                      <Link to="/saved">
                        <Bookmark className="w-4 h-4" />
                        Saved Jobs
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem className="rounded-lg" asChild>
                      <Link to="/account">
                        <Settings className="w-4 h-4" />
                        Account Settings
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      className="rounded-lg"
                      onClick={handleLogout}
                    >
                      <LogOut className="w-4 h-4" />
                      Logout
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <>
                <Button variant="ghost" asChild>
                  <Link to="/login">Log In</Link>
                </Button>
                <Button asChild>
                  <Link to="/signup">Sign Up</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
