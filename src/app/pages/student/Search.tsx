import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Briefcase, Calendar, Clock, Search as SearchIcon } from 'lucide-react';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Checkbox } from '../../components/ui/checkbox';
import { Card, CardContent, CardFooter, CardHeader } from '../../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { EmptyState, FieldError, PageHeader, Pager, VerifiedBadge } from '../../components/common';
import { GuidedTour } from '../../components/GuidedTour';
import { useAuth } from '../../contexts/AuthContext';
import { ApiError, get } from '../../lib/api';
import { LEVEL_HELP, LEVEL_LABELS, fmtDate } from '../../lib/format';

export interface ListingSummary {
  id: string;
  title: string;
  employerName: string;
  weeklyHours: number;
  level: string;
  deadline: string;
  skills: { id: number; name: string }[];
}

interface SkillGroup { group: string; skills: { id: number; name: string }[] }

export function ListingCard({ listing }: { listing: ListingSummary }) {
  return (
    <Card className="flex flex-col transition-shadow hover:shadow-lg">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-lg font-semibold leading-snug">{listing.title}</h3>
          <VerifiedBadge className="shrink-0" />
        </div>
        <p className="text-muted-foreground">{listing.employerName}</p>
      </CardHeader>
      <CardContent className="flex-1 space-y-3 text-sm">
        <div className="flex flex-wrap gap-1.5">
          {listing.skills.map((s) => <Badge key={s.id} variant="secondary">{s.name}</Badge>)}
        </div>
        <div className="space-y-1.5 text-muted-foreground">
          <p className="flex items-center gap-2"><Clock className="h-4 w-4" aria-hidden="true" /> {listing.weeklyHours} hours a week</p>
          <p className="flex items-center gap-2"><Briefcase className="h-4 w-4" aria-hidden="true" /> {LEVEL_LABELS[listing.level]}</p>
          <p className="flex items-center gap-2"><Calendar className="h-4 w-4" aria-hidden="true" /> Apply by {fmtDate(listing.deadline)}</p>
        </div>
      </CardContent>
      <CardFooter>
        <Button asChild className="w-full">
          <Link to={`/jobs/${listing.id}`}>View details</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}

const csv = (v: string | null) => (v ? v.split(',').filter(Boolean) : []);

export function Search() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [skillGroups, setSkillGroups] = useState<SkillGroup[]>([]);
  const [data, setData] = useState<{ total: number; page: number; pages: number; listings: ListingSummary[] } | null>(null);
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);
  const [keyword, setKeyword] = useState(params.get('q') || '');
  const [minHours, setMinHours] = useState(params.get('minHours') || '');
  const [maxHours, setMaxHours] = useState(params.get('maxHours') || '');

  const skills = csv(params.get('skills'));
  const levels = csv(params.get('levels'));
  const sort = params.get('sort') === 'deadline' ? 'deadline' : 'newest';

  const update = (changes: Record<string, string | null>, keepPage = false) => {
    // Always start from the address bar as it is now, so a delayed update never brings back old filters.
    const next = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    if (!keepPage) next.delete('page');
    setParams(next, { replace: true });
  };

  useEffect(() => {
    get<{ groups: SkillGroup[] }>('/api/skills').then((d) => setSkillGroups(d.groups)).catch(() => {});
  }, []);

  // Keyword and hours apply a moment after typing stops.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const now = new URLSearchParams(window.location.search);
      if ((now.get('q') || '') !== keyword.trim() || (now.get('minHours') || '') !== minHours || (now.get('maxHours') || '') !== maxHours) {
        update({ q: keyword.trim() || null, minHours: minHours || null, maxHours: maxHours || null });
      }
    }, 400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyword, minHours, maxHours]);

  useEffect(() => {
    const qs = new URLSearchParams();
    for (const k of ['q', 'skills', 'levels', 'minHours', 'maxHours', 'sort', 'page']) {
      const v = params.get(k);
      if (v) qs.set(k, v);
    }
    let cancelled = false;
    get(`/api/listings?${qs.toString()}`)
      .then((d) => {
        if (!cancelled) {
          setData(d);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setError({ field: err instanceof ApiError ? err.field : undefined, message: err.message });
      });
    return () => {
      cancelled = true;
    };
  }, [params]);

  const toggle = (key: 'skills' | 'levels', list: string[], value: string) => {
    const next = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
    update({ [key]: next.join(',') || null });
  };

  const clearAll = () => {
    setKeyword('');
    setMinHours('');
    setMaxHours('');
    setParams(new URLSearchParams(), { replace: true });
  };

  const filtersUsed = Boolean(keyword || minHours || maxHours || skills.length || levels.length);

  return (
    <div>
      <PageHeader title="Find remote work" subtitle="Every listing here was checked and approved by the administrator." />
      {user && <GuidedTour storageKey={`hirely-tour-${user.id}`} />}

      <div className="container mx-auto grid gap-6 px-4 py-8 lg:grid-cols-4">
        <aside id="tour-filters" className="h-fit space-y-5 rounded-xl bg-card p-5 shadow-md lg:col-span-1">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Filters</h2>
            <Button variant="link" size="sm" className="h-auto p-0" onClick={clearAll} disabled={!filtersUsed}>
              Clear filters
            </Button>
          </div>

          <fieldset className="space-y-2">
            <legend className="mb-1 text-sm font-medium">Hours per week</legend>
            <div className="flex items-center gap-2">
              <Label htmlFor="minHours" className="sr-only">Minimum hours</Label>
              <Input id="minHours" type="number" min={1} max={40} placeholder="Min" value={minHours} onChange={(e) => setMinHours(e.target.value)} />
              <span className="text-muted-foreground">to</span>
              <Label htmlFor="maxHours" className="sr-only">Maximum hours</Label>
              <Input id="maxHours" type="number" min={1} max={40} placeholder="Max" value={maxHours} onChange={(e) => setMaxHours(e.target.value)} />
            </div>
            {(error?.field === 'minHours' || error?.field === 'maxHours') && <FieldError message={error.message} />}
          </fieldset>

          <fieldset className="space-y-2">
            <legend className="mb-1 text-sm font-medium">Experience level</legend>
            {Object.keys(LEVEL_LABELS).map((lvl) => (
              <div key={lvl} className="flex items-start gap-2">
                <Checkbox id={`lvl-${lvl}`} checked={levels.includes(lvl)} onCheckedChange={() => toggle('levels', levels, lvl)} className="mt-0.5" />
                <Label htmlFor={`lvl-${lvl}`} className="cursor-pointer text-sm font-normal leading-tight">
                  {LEVEL_LABELS[lvl]}
                  <span className="block text-xs text-muted-foreground">{LEVEL_HELP[lvl]}</span>
                </Label>
              </div>
            ))}
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="mb-1 text-sm font-medium">Skills</legend>
            {skillGroups.map((g) => (
              <div key={g.group}>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{g.group}</p>
                <div className="space-y-1.5">
                  {g.skills.map((s) => (
                    <div key={s.id} className="flex items-center gap-2">
                      <Checkbox id={`skill-${s.id}`} checked={skills.includes(String(s.id))} onCheckedChange={() => toggle('skills', skills, String(s.id))} />
                      <Label htmlFor={`skill-${s.id}`} className="cursor-pointer text-sm font-normal">{s.name}</Label>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </fieldset>
        </aside>

        <section className="space-y-5 lg:col-span-3">
          <div className="flex flex-col gap-3 rounded-xl bg-card p-4 shadow-md md:flex-row md:items-end">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="tour-search">Search</Label>
              <div className="relative">
                <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  id="tour-search"
                  className="h-11 pl-9"
                  placeholder="Skill, title or keyword (for example Python)"
                  maxLength={100}
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                />
              </div>
              {error?.field === 'q' && <FieldError message={error.message} />}
            </div>
            <div className="space-y-1.5 md:w-56">
              <Label htmlFor="sort">Order</Label>
              <Select value={sort} onValueChange={(v) => update({ sort: v === 'deadline' ? 'deadline' : null })}>
                <SelectTrigger id="sort" className="h-11"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest first</SelectItem>
                  <SelectItem value="deadline">Earliest deadline first</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {error && !error.field && <FieldError message={error.message} />}

          <div id="tour-results">
            {data && (
              <p className="mb-4 text-sm text-muted-foreground">
                {data.total} {data.total === 1 ? 'listing' : 'listings'} found
              </p>
            )}
            {data && data.listings.length === 0 ? (
              <EmptyState title="No listings match">
                <p className="mb-4 text-muted-foreground">Try fewer filters or a different word.</p>
                <Button onClick={clearAll}>Clear filters</Button>
              </EmptyState>
            ) : (
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {data?.listings.map((l) => <ListingCard key={l.id} listing={l} />)}
              </div>
            )}
            {data && <Pager page={data.page} pages={data.pages} onPage={(p) => update({ page: String(p) }, true)} />}
          </div>
        </section>
      </div>
    </div>
  );
}
