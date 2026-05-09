import { useState } from 'react';
import { Link } from 'react-router';
import { HelpCircle, LifeBuoy, Search, ShieldCheck, SlidersHorizontal, Clock, TrendingUp } from 'lucide-react';
import { JobCard } from '../components/JobCard';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Switch } from '../components/ui/switch';
import { Label } from '../components/ui/label';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Tooltip, TooltipContent, TooltipTrigger } from '../components/ui/tooltip';
import { jobs, categories, jobTypes } from '../data/jobs';

export function Home() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [selectedType, setSelectedType] = useState('All Types');
  const [selectedExperience, setSelectedExperience] = useState('All Levels');
  const [showOnlyVerified, setShowOnlyVerified] = useState(true);
  const [showOnlyStudentFriendly, setShowOnlyStudentFriendly] = useState(true);
  const [showOnlyRemote, setShowOnlyRemote] = useState(false);
  const [showOnlyFlexible, setShowOnlyFlexible] = useState(false);
  const [showFilters, setShowFilters] = useState(true);
  const [showTutorial, setShowTutorial] = useState(true);

  const experienceLevels = ['All Levels', 'Entry', 'Beginner', 'Intermediate', 'Advanced'];

  const query = searchQuery.trim().toLowerCase();
  const filteredJobs = jobs.filter(job => {
    const matchesSearch =
      query.length === 0 ||
      job.title.toLowerCase().includes(query) ||
      job.company.toLowerCase().includes(query) ||
      job.location.toLowerCase().includes(query) ||
      job.skillsRequired.some(skill => skill.toLowerCase().includes(query));

    const matchesCategory = selectedCategory === 'All Categories' || job.category === selectedCategory;
    const matchesType = selectedType === 'All Types' || job.type === selectedType;
    const matchesExperience = selectedExperience === 'All Levels' || job.experienceLevel.toLowerCase() === selectedExperience.toLowerCase();
    const matchesVerified = !showOnlyVerified || job.verified;
    const matchesStudentFriendly = !showOnlyStudentFriendly || job.studentFriendly;
    const matchesRemote = !showOnlyRemote || job.remote;
    const matchesFlexible = !showOnlyFlexible || job.flexible;

    return matchesSearch && matchesCategory && matchesType && matchesExperience &&
           matchesVerified && matchesStudentFriendly && matchesRemote && matchesFlexible;
  });

  const studentFriendlyCount = jobs.filter(j => j.studentFriendly).length;
  const verifiedCount = jobs.filter(j => j.verified).length;

  return (
    <div className="min-h-screen bg-background">
      {showTutorial && (
        <div className="fixed inset-0 z-[60] bg-foreground/70" aria-hidden="true" />
      )}

      {/* Hero Section */}
      <section className="bg-primary text-primary-foreground py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-4xl md:text-5xl mb-4">Student-Friendly Jobs Made Easy</h1>
            <p className="text-xl mb-2 text-primary-foreground/80">
              Verified opportunities that work with your schedule. No more suspicious listings or unrealistic requirements.
            </p>
            <div className="flex items-center justify-center gap-6 text-sm text-primary-foreground/80 mt-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5" />
                <span>{verifiedCount} Verified Companies</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                <span>Flexible Schedules</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Safety Alert */}
      <section className="container mx-auto px-4 py-6">
        <Alert className="bg-secondary border-border">
          <ShieldCheck className="h-4 w-4 text-primary" />
          <AlertDescription className="text-secondary-foreground">
            <strong>Safety First:</strong> All jobs marked verified are guaranteed to not be scams.
          </AlertDescription>
        </Alert>
      </section>

      {/* Filters Section */}
      <section className="container mx-auto px-4 pb-8">
        <div className="relative rounded-xl bg-card p-6 shadow-md space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Lookup Jobs</h2>
              <p className="text-sm text-muted-foreground">Search, filter, and track roles from one place.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant={showFilters ? 'default' : 'outline'}
                className="rounded-xl"
                onClick={() => setShowFilters((current) => !current)}
                aria-expanded={showFilters}
                aria-controls="job-filters"
              >
                <SlidersHorizontal className="w-4 h-4 mr-2" />
                {showFilters ? 'Hide Filters' : 'Filter'}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="ml-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-muted text-muted-foreground" onClick={(event) => event.stopPropagation()}>
                      <HelpCircle className="h-3.5 w-3.5" />
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">
                    Show or hide filters for job type, remote work, flexibility, and experience level.
                  </TooltipContent>
                </Tooltip>
              </Button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="grid md:grid-cols-3 gap-3">
            <div className={`relative ${showTutorial ? 'z-[70]' : ''}`}>
              <Input
                placeholder="Job title, skills, or keyword..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`h-12 ${showTutorial ? 'bg-card ring-4 ring-primary shadow-xl' : ''}`}
              />
              {showTutorial && (
                <div className="absolute left-0 top-[calc(100%+0.75rem)] w-[min(20rem,calc(100vw-2rem))] rounded-xl border bg-popover p-4 text-popover-foreground shadow-xl">
                  <p className="text-sm font-medium">Enter your skills or job titles here to find matching roles.</p>
                  <Button size="sm" className="mt-3 rounded-xl" onClick={() => setShowTutorial(false)}>
                    Got it
                  </Button>
                </div>
              )}
            </div>
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="h-12">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categories.map(category => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={selectedType} onValueChange={setSelectedType}>
              <SelectTrigger className="h-12">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {jobTypes.map(type => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {showFilters && (
            <div id="job-filters" className="space-y-4">
              {/* Advanced Filters */}
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="verified"
                    checked={showOnlyVerified}
                    onCheckedChange={setShowOnlyVerified}
                  />
                  <Label htmlFor="verified" className="cursor-pointer">
                    Verified companies only
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="student-friendly"
                    checked={showOnlyStudentFriendly}
                    onCheckedChange={setShowOnlyStudentFriendly}
                  />
                  <Label htmlFor="student-friendly" className="cursor-pointer">
                    Student-friendly jobs only
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="remote"
                    checked={showOnlyRemote}
                    onCheckedChange={setShowOnlyRemote}
                  />
                  <Label htmlFor="remote" className="cursor-pointer">
                    Remote work
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="flexible"
                    checked={showOnlyFlexible}
                    onCheckedChange={setShowOnlyFlexible}
                  />
                  <Label htmlFor="flexible" className="cursor-pointer">
                    Flexible schedule
                  </Label>
                </div>
              </div>

              <div>
                <Select value={selectedExperience} onValueChange={setSelectedExperience}>
                  <SelectTrigger className="w-full md:w-64">
                    <SelectValue placeholder="Experience Level" />
                  </SelectTrigger>
                  <SelectContent>
                    {experienceLevels.map(level => (
                      <SelectItem key={level} value={level}>
                        {level === 'All Levels' ? level : `${level} Level`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Job Listings */}
      <section className="container mx-auto px-4 pb-12">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-semibold">
              {filteredJobs.length} {filteredJobs.length === 1 ? 'Job' : 'Jobs'} Available
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Showing {filteredJobs.filter(j => j.studentFriendly).length} student-friendly positions
            </p>
          </div>
        </div>

        {filteredJobs.length === 0 ? (
          <div className="text-center py-12 bg-card rounded-lg">
            <Search className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold text-muted-foreground mb-2">No jobs found</h3>
            <p className="text-muted-foreground mb-4">Try adjusting your filters or search criteria</p>
            <Button onClick={() => {
              setSearchQuery('');
              setSelectedCategory('All Categories');
              setSelectedType('All Types');
              setSelectedExperience('All Levels');
              setShowOnlyVerified(true);
              setShowOnlyStudentFriendly(true);
              setShowOnlyRemote(false);
              setShowOnlyFlexible(false);
            }}>
              Reset Filters
            </Button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredJobs.map(job => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        )}
      </section>

      {/* Trust & Safety Section */}
      <section className="bg-card py-16 border-y">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-12">Why Students Trust Us</h2>
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <div className="text-center">
              <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mx-auto mb-4">
                <ShieldCheck className="w-8 h-8 text-primary" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Verified Companies</h3>
              <p className="text-muted-foreground">
                Every company is manually verified. No scams, no suspicious pay offers, just real opportunities.
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-accent rounded-full flex items-center justify-center mx-auto mb-4">
                <Clock className="w-8 h-8 text-accent-foreground" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Track Everything</h3>
              <p className="text-muted-foreground">
                Never miss a deadline with our built-in application tracker. See all your applications in one place.
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-accent rounded-full flex items-center justify-center mx-auto mb-4">
                <TrendingUp className="w-8 h-8 text-accent-foreground" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Get Mentorship</h3>
              <p className="text-muted-foreground">
                Connect with professionals for career guidance, resume reviews, and interview prep.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="bg-primary text-primary-foreground py-16">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-4xl font-bold mb-2">{studentFriendlyCount}</div>
              <div className="text-primary-foreground/80">Student-Friendly Jobs</div>
            </div>
            <div>
              <div className="text-4xl font-bold mb-2">{verifiedCount}</div>
              <div className="text-primary-foreground/80">Verified Companies</div>
            </div>
            <div>
              <div className="text-4xl font-bold mb-2">150+</div>
              <div className="text-primary-foreground/80">Students Placed</div>
            </div>
            <div>
              <div className="text-4xl font-bold mb-2">Est. 2026</div>
              <div className="text-primary-foreground/80">Building Trust</div>
            </div>
          </div>
        </div>
      </section>

      <Button
        asChild
        size="icon"
        className="fixed bottom-6 right-6 z-30 h-12 w-12 rounded-full shadow-lg"
        title="Open support documentation"
        aria-label="Open support documentation"
      >
        <Link to="/support">
          <LifeBuoy className="h-5 w-5" />
        </Link>
      </Button>
    </div>
  );
}
