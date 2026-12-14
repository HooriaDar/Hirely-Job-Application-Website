import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { get, post, setAuthHandler } from '../lib/api';

export type Role = 'student' | 'employer' | 'admin';

export interface EmployerInfo {
  orgName: string;
  contactPerson: string;
  description: string;
  website: string;
  status: 'pending' | 'approved' | 'rejected' | 'suspended';
  reason: string | null;
  resubmitted: boolean;
  canResubmit: boolean;
}

export interface User {
  id: string;
  role: Role;
  fullName: string;
  email: string;
  needsPrivacy: boolean;
  employer: EmployerInfo | null;
}

interface AuthState {
  user: User | null;
  loading: boolean;
  teamEmail: string;
  setUser: (u: User | null) => void;
  refresh: () => Promise<User | null>;
  logout: () => Promise<void>;
  // True right after the user logs out on purpose, so page guards send them home, not to the log-in page.
  loggedOut: boolean;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

// REQ-F1-10 / Section 4.1.2 step 4: where each role lands after logging in.
export function homeFor(user: User | null) {
  if (!user) return '/';
  if (user.needsPrivacy) return '/privacy/accept';
  if (user.role === 'student') return '/jobs';
  if (user.role === 'admin') return '/admin';
  return user.employer?.status === 'approved' ? '/employer/listings' : '/employer/status';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [teamEmail, setTeamEmail] = useState('hirely.team@example.com');

  const refresh = useCallback(async () => {
    try {
      const data = await get<{ user: User | null }>('/api/auth/me');
      setUser(data.user);
      return data.user;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    Promise.all([
      refresh(),
      get<{ teamEmail: string }>('/api/config').then((c) => setTeamEmail(c.teamEmail)).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, [refresh]);

  useEffect(() => {
    setAuthHandler((code) => {
      if (code === 'LOGIN') setUser(null);
      if (code === 'PRIVACY') refresh();
    });
  }, [refresh]);

  const [loggedOut, setLoggedOut] = useState(false);

  const setUserAndFlag = useCallback((u: User | null) => {
    if (u) setLoggedOut(false);
    setUser(u);
  }, []);

  const logout = useCallback(async () => {
    try {
      await post('/api/auth/logout');
    } finally {
      setLoggedOut(true);
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({ user, loading, teamEmail, setUser: setUserAndFlag, refresh, logout, loggedOut }),
    [user, loading, teamEmail, setUserAndFlag, refresh, logout, loggedOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
