import { Link } from 'react-router';
import { useAuth } from '../contexts/AuthContext';

export function Footer() {
  const { teamEmail } = useAuth();
  return (
    <footer className="mt-auto border-t bg-sidebar text-sidebar-foreground">
      <div className="container mx-auto flex flex-col gap-4 px-4 py-8 text-sm md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-semibold">Hirely: a student remote work board for GIKI</p>
          <p className="text-muted-foreground">
            A course project by Group 6 for Software Engineering (CS-325) at GIKI. Not an official GIKI service.
          </p>
        </div>
        <nav className="flex flex-wrap gap-4" aria-label="Footer">
          <Link to="/help" className="hover:text-primary">Help</Link>
          <Link to="/privacy" className="hover:text-primary">Privacy notice</Link>
          <Link to="/register-employer" className="hover:text-primary">Register as employer</Link>
          <a href={`mailto:${teamEmail}`} className="hover:text-primary">{teamEmail}</a>
        </nav>
      </div>
    </footer>
  );
}
