import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router';
import { MapPin, Briefcase, DollarSign, Clock, Building2, ArrowLeft, ShieldCheck, AlertTriangle, Calendar, Wifi, Zap, ThumbsUp } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Separator } from '../components/ui/separator';
import { Alert, AlertDescription } from '../components/ui/alert';
import { toast } from 'sonner';
import { jobs } from '../data/jobs';
import { isJobSaved, saveJob } from '../lib/savedJobs';

export function JobDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const job = jobs.find(j => j.id === id);
  const [isSaved, setIsSaved] = useState(() => (id ? isJobSaved(id) : false));

  useEffect(() => {
    setIsSaved(id ? isJobSaved(id) : false);
  }, [id]);

  const handleSaveJob = () => {
    if (!job) return;
    saveJob(job.id);
    setIsSaved(true);
    toast.success('Job saved successfully!', {
      description: 'You can find this job on the Saved Jobs page.',
      icon: <ThumbsUp className="w-4 h-4" />,
    });
  };

  if (!job) {
    return (
      <div className="container mx-auto px-4 py-12 text-center">
        <h2 className="text-2xl font-semibold mb-4">Job not found</h2>
        <Button asChild>
          <Link to="/">Back to Jobs</Link>
        </Button>
      </div>
    );
  }

  const daysAgo = Math.floor(
    (new Date().getTime() - new Date(job.postedDate).getTime()) / (1000 * 60 * 60 * 24)
  );

  const daysUntilDeadline = job.applicationDeadline
    ? Math.ceil((new Date(job.applicationDeadline).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
    : null;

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

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <Button 
          variant="ghost" 
          className="mb-6"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Jobs
        </Button>

        {/* Trust Alert */}
        {!job.verified && (
          <Alert className="mb-6 bg-secondary border-border">
            <AlertTriangle className="h-4 w-4 text-primary" />
            <AlertDescription className="text-secondary-foreground">
              <strong>Caution:</strong> This company is not verified. Please research carefully before applying.
            </AlertDescription>
          </Alert>
        )}

        {!job.verified && (
          <Alert className="mb-6 bg-accent border-border">
            <AlertDescription className="text-accent-foreground">
              <strong>Note:</strong> This position may require more experience or time than typical student roles.
              Review requirements carefully.
            </AlertDescription>
          </Alert>
        )}

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-start gap-4">
                  {job.logo && (
                    <img 
                      src={job.logo} 
                      alt={job.company} 
                      className="w-16 h-16 rounded-lg object-cover"
                    />
                  )}
                  <div className="flex-1">
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <h1 className="text-3xl font-bold">{job.title}</h1>
                      {job.verified && (
                        <ShieldCheck className="w-8 h-8 text-primary flex-shrink-0" title="Verified Company" />
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-lg text-muted-foreground mb-3">
                      <Building2 className="w-5 h-5" />
                      <span>{job.company}</span>
                      {job.verified && (
                        <Badge className="bg-accent text-accent-foreground">Verified</Badge>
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
                        <Badge variant="outline" className="gap-1">
                          <Zap className="w-3 h-3" />
                          Flexible Schedule
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <MapPin className="w-5 h-5" />
                    <span>{job.location}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <DollarSign className="w-5 h-5" />
                    <span>{job.salary}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Briefcase className="w-5 h-5" />
                    <span>{job.timeCommitment}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="w-5 h-5" />
                    <span>Posted {daysAgo === 0 ? 'today' : `${daysAgo} day${daysAgo > 1 ? 's' : ''} ago`}</span>
                  </div>
                  {job.applicationDeadline && daysUntilDeadline !== null && (
                    <div className="flex items-center gap-2 md:col-span-2">
                      <Calendar className={`w-5 h-5 ${daysUntilDeadline <= 3 ? 'text-destructive' : 'text-muted-foreground'}`} />
                      <span className={daysUntilDeadline <= 3 ? 'text-destructive font-medium' : 'text-muted-foreground'}>
                        Application Deadline: {daysUntilDeadline > 0 ? `${daysUntilDeadline} days left` : 'Today!'}
                      </span>
                    </div>
                  )}
                </div>

                <Separator />

                <div>
                  <h2 className="text-xl font-semibold mb-3">Job Description</h2>
                  <p className="text-foreground leading-relaxed">{job.description}</p>
                </div>

                {job.verified && (
                  <>
                    <Separator />
                    <div className="bg-secondary border border-border rounded-lg p-4">
                      <h3 className="font-semibold text-secondary-foreground mb-2">Why This is Verified:</h3>
                      <ul className="space-y-1 text-sm text-secondary-foreground/90">
                        {job.flexible && <li>✓ Flexible schedule - work around your classes</li>}
                        {job.remote && <li>✓ Remote work - no commute required</li>}
                        {job.experienceLevel === 'entry' || job.experienceLevel === 'beginner' ? <li>✓ No prior professional experience needed</li> : null}
                        <li>✓ Verified company with realistic pay</li>
                        {job.timeCommitment.includes('10-20') || job.timeCommitment.includes('15-20') ? <li>✓ Part-time hours that fit student life</li> : null}
                      </ul>
                    </div>
                  </>
                )}

                <Separator />

                <div>
                  <h2 className="text-xl font-semibold mb-3">Responsibilities</h2>
                  <ul className="space-y-2">
                    {job.responsibilities.map((resp, index) => (
                      <li key={index} className="flex gap-2">
                        <span className="text-primary mt-1">•</span>
                        <span className="text-foreground">{resp}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Separator />

                <div>
                  <h2 className="text-xl font-semibold mb-3">Requirements</h2>
                  <ul className="space-y-2">
                    {job.requirements.map((req, index) => (
                      <li key={index} className="flex gap-2">
                        <span className="text-primary mt-1">•</span>
                        <span className="text-foreground">{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Separator />

                <div>
                  <h2 className="text-xl font-semibold mb-3">Skills Required</h2>
                  <div className="flex flex-wrap gap-2">
                    {job.skillsRequired.map((skill, index) => (
                      <Badge key={index} variant="secondary">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>

                <Separator />

                <div>
                  <h2 className="text-xl font-semibold mb-3">Benefits</h2>
                  <ul className="space-y-2">
                    {job.benefits.map((benefit, index) => (
                      <li key={index} className="flex gap-2">
                        <span className="text-primary mt-1">•</span>
                        <span className="text-foreground">{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle>Apply for this position</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {job.verified ? (
                  <p className="text-sm text-muted-foreground">
                    This verified position offers realistic pay and flexible hours.
                    Join {job.company} and gain valuable experience!
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Review the requirements carefully. This position may require more experience or availability
                    than typical student roles.
                  </p>
                )}

                <Button asChild className="w-full" size="lg" disabled={!job.verified}>
                  <Link to={`/jobs/${job.id}/apply`}>
                    {job.verified ? 'Apply Now' : 'Not Verified'}
                  </Link>
                </Button>

                {job.verified && (
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={handleSaveJob}
                    disabled={isSaved}
                  >
                    {isSaved ? 'Job Saved' : 'Save Job'}
                  </Button>
                )}
                
                <Separator />
                
                <div className="space-y-3 text-sm">
                  <div>
                    <div className="font-semibold text-foreground mb-1">Employment Type</div>
                    <div className="text-muted-foreground">{job.type}</div>
                  </div>
                  <div>
                    <div className="font-semibold text-foreground mb-1">Category</div>
                    <div className="text-muted-foreground">{job.category}</div>
                  </div>
                  <div>
                    <div className="font-semibold mb-1">Experience Level</div>
                    <div className="text-muted-foreground">{capitalizeLevel(job.experienceLevel)}</div>
                  </div>
                  <div>
                    <div className="font-semibold text-foreground mb-1">Time Commitment</div>
                    <div className="text-muted-foreground">{job.timeCommitment}</div>
                  </div>
                  <div>
                    <div className="font-semibold text-foreground mb-1">Salary Range</div>
                    <div className="text-muted-foreground">{job.salary}</div>
                  </div>
                </div>

                {job.verified && (
                  <>
                    <Separator />
                    <div className="bg-secondary border border-border rounded-lg p-3">
                      <div className="flex items-center gap-2 text-secondary-foreground font-semibold mb-2">
                        <ShieldCheck className="w-4 h-4" />
                        <span>Verified & Safe</span>
                      </div>
                      <p className="text-xs text-secondary-foreground/80">
                        This company has been verified and offers realistic student pay rates.
                      </p>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
