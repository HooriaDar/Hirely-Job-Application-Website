import { Link } from 'react-router';
import { MapPin, Briefcase, DollarSign, Clock, ShieldCheck, AlertTriangle, Calendar, Wifi, CheckCircle2 } from 'lucide-react';
import { Card, CardContent, CardFooter, CardHeader } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Job } from '../data/jobs';

interface JobCardProps {
  job: Job;
}

export function JobCard({ job }: JobCardProps) {
  const daysAgo = Math.floor(
    (new Date().getTime() - new Date(job.postedDate).getTime()) / (1000 * 60 * 60 * 24)
  );

  const getExperienceLevelColor = () => {
    switch (job.experienceLevel.toLowerCase()) {
      case 'entry':
      case 'beginner':
        return 'bg-secondary text-secondary-foreground';
      case 'intermediate':
        return 'bg-accent text-accent-foreground';
      case 'advanced':
        return 'bg-primary/15 text-primary';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  const capitalizeLevel = (level: string) => {
    return level.charAt(0).toUpperCase() + level.slice(1);
  };

  const daysUntilDeadline = job.applicationDeadline
    ? Math.ceil((new Date(job.applicationDeadline).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
    : null;

  return (
    <Card className={`hover:shadow-lg transition-shadow flex flex-col ${!job.verified ? 'opacity-60' : ''}`}>
      <CardHeader>
        <div className="flex items-start gap-4">
          {job.logo && (
            <img 
              src={job.logo} 
              alt={job.company} 
              className="w-12 h-12 rounded-lg object-cover"
            />
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-1">
              <h3 className="font-semibold text-lg truncate">{job.title}</h3>
              {job.verified && (
                <ShieldCheck className="w-5 h-5 text-primary flex-shrink-0" title="Verified Company" />
              )}
              {!job.verified && (
                <AlertTriangle className="w-5 h-5 text-primary flex-shrink-0" title="Unverified Listing" />
              )}
            </div>
            <div className="mb-2 flex items-center gap-1.5 text-muted-foreground">
              <p>{job.company}</p>
              {job.verified && (
                <Badge variant="outline" className="h-5 gap-1 rounded-full px-1.5 text-[11px]">
                  <CheckCircle2 className="h-3 w-3 text-accent-foreground" aria-hidden="true" />
                  Verified
                </Badge>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">{job.type}</Badge>
              <Badge className={getExperienceLevelColor()}>
                {capitalizeLevel(job.experienceLevel)}
              </Badge>
              {job.verified && (
                <Badge className="bg-primary text-primary-foreground">Verified</Badge>
              )}
              {job.remote && (
                <Badge variant="outline" className="gap-1">
                  <Wifi className="w-3 h-3" />
                  Remote
                </Badge>
              )}
              {job.flexible && (
                <Badge variant="outline">Flexible</Badge>
              )}
            </div>
          </div>
        </div>
      </CardHeader>


      <CardContent className="flex-1 flex flex-col">
        <div className="space-y-2 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4" />
            <span>{job.location}</span>
          </div>
          <div className="flex items-center gap-2">
            <DollarSign className="w-4 h-4" />
            <span>{job.salary}</span>
          </div>
          <div className="flex items-center gap-2">
            <Briefcase className="w-4 h-4" />
            <span>{job.timeCommitment}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4" />
            <span>Posted {daysAgo === 0 ? 'today' : `${daysAgo} day${daysAgo > 1 ? 's' : ''} ago`}</span>
          </div>
          {job.applicationDeadline && daysUntilDeadline !== null && (
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              <span className={daysUntilDeadline <= 3 ? 'text-destructive font-medium' : ''}>
                Deadline: {daysUntilDeadline > 0 ? `${daysUntilDeadline} days left` : 'Today!'}
              </span>
            </div>
          )}
        </div>
        <p className="mt-4 text-foreground line-clamp-2">{job.description}</p>
      </CardContent>

      <CardFooter className="mt-auto">
        <Button asChild className="w-full" disabled={!job.verified}>
          <Link to={`/jobs/${job.id}`}>
            {job.verified ? 'View Details' : 'Not Verified'}
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
