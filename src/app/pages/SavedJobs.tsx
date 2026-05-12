import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Bookmark, Search, Trash2 } from 'lucide-react';
import { JobCard } from '../components/JobCard';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { jobs } from '../data/jobs';
import { getSavedJobIds, removeSavedJob } from '../lib/savedJobs';

export function SavedJobs() {
  const [savedJobIds, setSavedJobIds] = useState<string[]>([]);

  useEffect(() => {
    setSavedJobIds(getSavedJobIds());
  }, []);

  const savedJobs = jobs.filter((job) => savedJobIds.includes(job.id));

  const handleRemoveSavedJob = (jobId: string) => {
    removeSavedJob(jobId);
    setSavedJobIds(getSavedJobIds());
  };

  return (
    <div className="min-h-screen bg-background">
      <section className="bg-primary text-primary-foreground py-12">
        <div className="container mx-auto px-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-3xl md:text-4xl mb-2">Saved Jobs</h1>
              <p className="text-primary-foreground/80">
                Keep promising roles close while you compare deadlines, pay, and fit.
              </p>
            </div>
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-foreground/15">
              <Bookmark className="h-7 w-7" />
            </div>
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-8">
        {savedJobs.length > 0 ? (
          <>
            <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-2xl font-semibold">
                  {savedJobs.length} saved {savedJobs.length === 1 ? 'role' : 'roles'}
                </h2>
                <p className="text-sm text-muted-foreground">
                  Open a listing to apply, or remove it when it is no longer a fit.
                </p>
              </div>
              <Button asChild variant="outline">
                <Link to="/">
                  <Search className="mr-2 h-4 w-4" />
                  Find More Jobs
                </Link>
              </Button>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {savedJobs.map((job) => (
                <div key={job.id} className="space-y-3">
                  <JobCard job={job} />
                  <Button
                    variant="outline"
                    className="w-full text-destructive hover:text-destructive/80"
                    onClick={() => handleRemoveSavedJob(job.id)}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Remove from Saved
                  </Button>
                </div>
              ))}
            </div>
          </>
        ) : (
          <Card className="mx-auto max-w-2xl text-center">
            <CardContent className="py-12">
              <Bookmark className="mx-auto mb-4 h-16 w-16 text-muted-foreground" />
              <h2 className="mb-2 text-2xl font-semibold">No saved jobs yet</h2>
              <p className="mb-6 text-muted-foreground">
                Save roles from a job detail page and they will appear here.
              </p>
              <Button asChild>
                <Link to="/">Browse Jobs</Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  );
}
