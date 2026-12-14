import { Link, Navigate } from 'react-router';
import { ClipboardList, Search, ShieldCheck } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { PageSpinner } from '../../components/common';
import { homeFor, useAuth } from '../../contexts/AuthContext';

export function Landing() {
  const { user, loading } = useAuth();
  if (loading) return <PageSpinner />;
  if (user) return <Navigate to={homeFor(user)} replace />;

  return (
    <div className="bg-background">
      <section className="bg-primary py-20 text-primary-foreground">
        <div className="container mx-auto max-w-3xl px-4 text-center">
          <h1 className="mb-4 text-4xl md:text-5xl">Checked remote work for GIKI students</h1>
          <p className="mb-8 text-xl text-primary-foreground/85">
            Every employer and listing is checked by an administrator before you see it. Apply with your CV and keep
            track of every application in one place.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button size="lg" variant="secondary" asChild>
              <Link to="/signup">Sign up with your GIKI email</Link>
            </Button>
            <Button size="lg" variant="outline" className="border-primary-foreground/60 bg-transparent text-primary-foreground hover:bg-primary-foreground/10" asChild>
              <Link to="/login">Log in</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="container mx-auto grid max-w-5xl gap-8 px-4 py-16 md:grid-cols-3">
        {[
          { icon: ShieldCheck, title: 'Verified listings', text: 'The administrator checks each employer and each listing against a written guide. Only approved listings carry the verified badge and reach students.' },
          { icon: Search, title: 'Work at your level', text: 'Filter by skill, hours per week and experience level, from Beginner (no earlier paid work) to Advanced.' },
          { icon: ClipboardList, title: 'Track every application', text: 'See the status, deadline and your own follow-up date for every application on one page.' },
        ].map(({ icon: Icon, title, text }) => (
          <div key={title} className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-secondary">
              <Icon className="h-8 w-8 text-primary" aria-hidden="true" />
            </div>
            <h2 className="mb-2 text-lg font-semibold">{title}</h2>
            <p className="text-muted-foreground">{text}</p>
          </div>
        ))}
      </section>

      <section className="border-t bg-card py-12">
        <div className="container mx-auto max-w-3xl px-4 text-center">
          <h2 className="mb-2 text-2xl font-semibold">Have remote work that suits students?</h2>
          <p className="mb-6 text-muted-foreground">
            Companies, alumni and individuals can register. The administrator checks your details before your listings go live.
          </p>
          <Button asChild>
            <Link to="/register-employer">Register as an employer</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
