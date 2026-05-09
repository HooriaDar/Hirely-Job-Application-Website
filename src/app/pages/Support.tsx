import { Link } from 'react-router';
import { BookOpen, CheckCircle2, ClipboardList, HelpCircle, LifeBuoy, Search, ShieldCheck, UserRound } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';

const sections = [
  {
    title: 'Getting Started',
    description: 'Set up your profile and choose the right role.',
    icon: UserRound,
    items: [
      {
        label: 'Complete your profile',
        text: 'Open the avatar menu and go to Account Settings. Add your name and keep your skills current so Hirely can improve your verified job matches.',
      },
      {
        label: 'Select your role',
        text: 'Choose Student to browse internships and freelance roles. Choose Recruiter to post opportunities. You can update this later in Account Settings.',
      },
      {
        label: 'Use verified listings',
        text: 'Look for the blue checkmark. Verified listings are manually reviewed by the Hirely team before they appear in search results.',
      },
    ],
  },
  {
    title: 'Finding And Applying',
    description: 'Use search tools to find relevant roles faster.',
    icon: Search,
    items: [
      {
        label: 'Use filters',
        text: 'Open Filter to narrow roles by Remote, Hybrid, or On-site work. Use commitment filters to compare part-time and full-time roles.',
      },
      {
        label: 'Read job tags',
        text: 'Choose Beginner or Entry-Level tags when you want roles designed for undergraduates and early-career applicants.',
      },
      {
        label: 'Save roles',
        text: 'Click Save on a job detail page. A confirmation appears when the role is added to your saved list.',
      },
      {
        label: 'Submit applications',
        text: 'Click Apply, upload your CV, and add additional information. A cover letter is optional when additional information is provided.',
      },
    ],
  },
  {
    title: 'Managing Applications',
    description: 'Track each role from submission to follow-up.',
    icon: ClipboardList,
    items: [
      {
        label: 'Track your status',
        text: 'Open My Applications from the top navigation bar to review all submitted roles and deadlines.',
      },
      {
        label: 'Submitted',
        text: 'Your application has reached the recruiter.',
      },
      {
        label: 'Under Review',
        text: 'The employer is screening candidates.',
      },
      {
        label: 'Session Requested',
        text: 'The employer has invited you for an initial discussion. Click Accept to confirm the request.',
      },
    ],
  },
  {
    title: 'Troubleshooting',
    description: 'Resolve common issues and report problems.',
    icon: LifeBuoy,
    items: [
      {
        label: 'Features in progress',
        text: 'Some resources and discussion threads may be unavailable while they are being prepared for the next update.',
      },
      {
        label: 'Password help',
        text: 'Use Forgot Password on the login page. Follow the password requirements shown in the form.',
      },
      {
        label: 'Exit a screen',
        text: 'Use the X button or Back button at the top of a task window to return to the main dashboard.',
      },
      {
        label: 'Report a problem',
        text: 'Use Contact Us to report a bug, broken redirect, or suspicious listing.',
      },
    ],
  },
];

export function Support() {
  return (
    <div className="min-h-screen bg-background">
      <section className="bg-primary text-primary-foreground py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl">
            <Badge className="mb-4 rounded-full bg-primary-foreground/15 text-primary-foreground">
              Support Documentation
            </Badge>
            <h1 className="text-4xl md:text-5xl mb-4">Hirely Help Center</h1>
            <p className="text-xl text-primary-foreground/80">
              Follow these steps to set up your profile, find verified roles, and manage applications with confidence.
            </p>
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-10">
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="rounded-xl shadow-sm">
            <CardContent className="flex items-center gap-3 pt-6">
              <ShieldCheck className="h-8 w-8 text-primary" />
              <div>
                <p className="font-semibold">Verified listings</p>
                <p className="text-sm text-muted-foreground">Use checked roles first.</p>
              </div>
            </CardContent>
          </Card>
          <Card className="rounded-xl shadow-sm">
            <CardContent className="flex items-center gap-3 pt-6">
              <BookOpen className="h-8 w-8 text-primary" />
              <div>
                <p className="font-semibold">Quick guidance</p>
                <p className="text-sm text-muted-foreground">Read short task steps.</p>
              </div>
            </CardContent>
          </Card>
          <Card className="rounded-xl shadow-sm">
            <CardContent className="flex items-center gap-3 pt-6">
              <HelpCircle className="h-8 w-8 text-primary" />
              <div>
                <p className="font-semibold">Need help?</p>
                <p className="text-sm text-muted-foreground">Contact support anytime.</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="container mx-auto px-4 pb-16">
        <div className="grid gap-6 lg:grid-cols-2">
          {sections.map((section) => {
            const Icon = section.icon;
            return (
              <Card key={section.title} className="rounded-xl shadow-md">
                <CardHeader>
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-secondary">
                    <Icon className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle>{section.title}</CardTitle>
                  <CardDescription>{section.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {section.items.map((item) => (
                    <div key={item.label} className="flex gap-3">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-accent-foreground" />
                      <div>
                        <p className="font-medium">{item.label}</p>
                        <p className="text-sm text-muted-foreground">{item.text}</p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Card className="mt-8 rounded-xl border-border bg-secondary shadow-sm">
          <CardContent className="flex flex-col gap-4 pt-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-xl font-semibold">Still need assistance?</h2>
              <p className="text-sm text-muted-foreground">
                Send a message through Contact Us and include the page where the issue happened.
              </p>
            </div>
            <Button asChild className="rounded-xl">
              <Link to="/contact">Contact Us</Link>
            </Button>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
