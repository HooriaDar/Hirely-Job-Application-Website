import { useState } from 'react';
import { Link } from 'react-router';
import { FileText, Calendar, Clock, CheckCircle, XCircle, Eye, Trash2, Plus, Filter } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Application } from '../data/jobs';

// Mock application data - in real app would come from backend/database
const mockApplications: Application[] = [
  {
    id: '1',
    jobId: '1',
    jobTitle: 'Junior Frontend Developer (Remote)',
    company: 'TechCorp Solutions',
    appliedDate: '2026-04-02',
    status: 'interview',
    deadline: '2026-04-20',
    nextStep: 'Technical interview scheduled for April 10',
    notes: 'Completed coding challenge. Hiring manager seemed impressed with portfolio.'
  },
  {
    id: '2',
    jobId: '2',
    jobTitle: 'UI/UX Design Intern',
    company: 'DesignHub Inc',
    appliedDate: '2026-03-30',
    status: 'reviewing',
    deadline: '2026-04-15',
    nextStep: 'Waiting for portfolio review',
    notes: 'Submitted portfolio and cover letter. Follow up on April 8.'
  },
  {
    id: '3',
    jobId: '3',
    jobTitle: 'Campus Brand Ambassador',
    company: 'GrowthLabs',
    appliedDate: '2026-04-01',
    status: 'offer',
    nextStep: 'Accept or decline by April 12',
    notes: 'Received offer! $18/hr + bonuses. Need to decide by Friday.'
  },
  {
    id: '4',
    jobId: '6',
    jobTitle: 'Content Writer for Student Blog',
    company: 'Campus Connect Media',
    appliedDate: '2026-03-25',
    status: 'applied',
    deadline: '2026-04-18',
    nextStep: 'Wait for initial response',
    notes: 'Submitted 3 writing samples. Should hear back within 2 weeks.'
  },
  {
    id: '5',
    jobId: '5',
    jobTitle: 'Student Tutor - Computer Science',
    company: 'EduConnect',
    appliedDate: '2026-03-20',
    status: 'rejected',
    notes: 'Not selected. They went with someone with more teaching experience.'
  }
];

export function ApplicationTracker() {
  const [applications, setApplications] = useState<Application[]>(mockApplications);
  const [sortBy, setSortBy] = useState<string>('date');

  const getStatusColor = (status: Application['status']) => {
    switch (status) {
      case 'applied':
        return 'bg-primary/15 text-primary';
      case 'reviewing':
        return 'bg-secondary text-secondary-foreground';
      case 'interview':
        return 'bg-primary/15 text-primary';
      case 'offer':
        return 'bg-accent text-accent-foreground';
      case 'rejected':
        return 'bg-destructive/10 text-destructive';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  const getStatusIcon = (status: Application['status']) => {
    switch (status) {
      case 'offer':
        return <CheckCircle className="w-4 h-4" />;
      case 'rejected':
        return <XCircle className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const filterByStatus = (status?: Application['status']) => {
    if (!status) return applications;
    return applications.filter(app => app.status === status);
  };

  const sortApplications = (apps: Application[]) => {
    const sorted = [...apps];
    switch (sortBy) {
      case 'date':
        return sorted.sort((a, b) => new Date(b.appliedDate).getTime() - new Date(a.appliedDate).getTime());
      case 'deadline':
        return sorted.sort((a, b) => {
          if (!a.deadline) return 1;
          if (!b.deadline) return -1;
          return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
        });
      case 'company':
        return sorted.sort((a, b) => a.company.localeCompare(b.company));
      default:
        return sorted;
    }
  };

  const deleteApplication = (id: string) => {
    setApplications(applications.filter(app => app.id !== id));
  };

  const getDaysUntilDeadline = (deadline?: string) => {
    if (!deadline) return null;
    const days = Math.ceil((new Date(deadline).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
    return days;
  };

  const stats = {
    total: applications.length,
    applied: filterByStatus('applied').length,
    reviewing: filterByStatus('reviewing').length,
    interview: filterByStatus('interview').length,
    offer: filterByStatus('offer').length,
    rejected: filterByStatus('rejected').length
  };

  const ApplicationCard = ({ app }: { app: Application }) => {
    const daysUntilDeadline = getDaysUntilDeadline(app.deadline);

    return (
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <CardTitle className="text-lg mb-1">{app.jobTitle}</CardTitle>
              <CardDescription>{app.company}</CardDescription>
            </div>
            <Badge className={`${getStatusColor(app.status)} gap-1`}>
              {getStatusIcon(app.status)}
              {app.status}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              <span>Applied: {new Date(app.appliedDate).toLocaleDateString()}</span>
            </div>
            {app.deadline && (
              <div className="flex items-center gap-1">
                <Clock className={`w-4 h-4 ${daysUntilDeadline && daysUntilDeadline <= 3 ? 'text-destructive' : ''}`} />
                <span className={daysUntilDeadline && daysUntilDeadline <= 3 ? 'text-destructive font-medium' : ''}>
                  Deadline: {daysUntilDeadline && daysUntilDeadline > 0 ? `${daysUntilDeadline} days` : 'Today'}
                </span>
              </div>
            )}
          </div>

          {app.nextStep && (
            <div className="bg-secondary border border-border rounded-lg p-3">
              <p className="text-sm font-medium text-secondary-foreground mb-1">Next Step:</p>
              <p className="text-sm text-secondary-foreground/80">{app.nextStep}</p>
            </div>
          )}

          {app.notes && (
            <div className="border-t pt-3">
              <p className="text-sm text-muted-foreground">{app.notes}</p>
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <Button asChild variant="outline" size="sm" className="flex-1">
              <Link to={`/jobs/${app.jobId}`}>
                <Eye className="w-4 h-4 mr-1" />
                View Job
              </Link>
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => deleteApplication(app.id)}
              className="text-destructive hover:text-destructive/80"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-primary text-primary-foreground py-12">
        <div className="container mx-auto px-4">
          <h1 className="text-3xl md:text-4xl mb-2">Application Tracker</h1>
          <p className="text-primary-foreground/80">Track all your applications in one place - never miss a deadline!</p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6 text-center">
              <div className="text-2xl font-bold text-foreground">{stats.total}</div>
              <div className="text-sm text-muted-foreground">Total</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <div className="text-2xl font-bold text-primary">{stats.applied}</div>
              <div className="text-sm text-muted-foreground">Applied</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <div className="text-2xl font-bold text-secondary-foreground">{stats.reviewing}</div>
              <div className="text-sm text-muted-foreground">Reviewing</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <div className="text-2xl font-bold text-accent-foreground">{stats.interview}</div>
              <div className="text-sm text-muted-foreground">Interview</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <div className="text-2xl font-bold text-primary">{stats.offer}</div>
              <div className="text-sm text-muted-foreground">Offers</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <div className="text-2xl font-bold text-destructive">{stats.rejected}</div>
              <div className="text-sm text-muted-foreground">Rejected</div>
            </CardContent>
          </Card>
        </div>

        {/* Controls */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-muted-foreground" />
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date">Sort by Date</SelectItem>
                <SelectItem value="deadline">Sort by Deadline</SelectItem>
                <SelectItem value="company">Sort by Company</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button asChild>
            <Link to="/">
              <Plus className="w-4 h-4 mr-2" />
              Find More Jobs
            </Link>
          </Button>
        </div>

        {/* Applications Tabs */}
        <Tabs defaultValue="all" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 md:grid-cols-7">
            <TabsTrigger value="all">All ({stats.total})</TabsTrigger>
            <TabsTrigger value="applied">Applied ({stats.applied})</TabsTrigger>
            <TabsTrigger value="reviewing">Reviewing ({stats.reviewing})</TabsTrigger>
            <TabsTrigger value="interview">Interview ({stats.interview})</TabsTrigger>
            <TabsTrigger value="offer">Offers ({stats.offer})</TabsTrigger>
            <TabsTrigger value="rejected">Rejected ({stats.rejected})</TabsTrigger>
            <TabsTrigger value="urgent">Urgent</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-4">
            {sortApplications(applications).map(app => (
              <ApplicationCard key={app.id} app={app} />
            ))}
          </TabsContent>

          <TabsContent value="applied" className="space-y-4">
            {sortApplications(filterByStatus('applied')).map(app => (
              <ApplicationCard key={app.id} app={app} />
            ))}
          </TabsContent>

          <TabsContent value="reviewing" className="space-y-4">
            {sortApplications(filterByStatus('reviewing')).map(app => (
              <ApplicationCard key={app.id} app={app} />
            ))}
          </TabsContent>

          <TabsContent value="interview" className="space-y-4">
            {sortApplications(filterByStatus('interview')).map(app => (
              <ApplicationCard key={app.id} app={app} />
            ))}
          </TabsContent>

          <TabsContent value="offer" className="space-y-4">
            {sortApplications(filterByStatus('offer')).map(app => (
              <ApplicationCard key={app.id} app={app} />
            ))}
          </TabsContent>

          <TabsContent value="rejected" className="space-y-4">
            {sortApplications(filterByStatus('rejected')).map(app => (
              <ApplicationCard key={app.id} app={app} />
            ))}
          </TabsContent>

          <TabsContent value="urgent" className="space-y-4">
            {sortApplications(applications.filter(app => {
              const days = getDaysUntilDeadline(app.deadline);
              return days !== null && days <= 3 && days >= 0;
            })).map(app => (
              <ApplicationCard key={app.id} app={app} />
            ))}
          </TabsContent>
        </Tabs>

        {applications.length === 0 && (
          <div className="text-center py-12">
            <FileText className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold text-muted-foreground mb-2">No applications yet</h3>
            <p className="text-muted-foreground mb-6">Start applying to jobs to track them here!</p>
            <Button asChild>
              <Link to="/">Browse Jobs</Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
