import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Button } from './ui/button';

// Section 2.6: a skippable guided tour on a student's first visit. It points to the search box,
// the filters, the Apply button (on each listing) and the tracker.
const STEPS = [
  { target: '#tour-search', title: 'Search', text: 'Type a skill or a word from the job title or description to search the verified listings.' },
  { target: '#tour-filters', title: 'Filters', text: 'Narrow the list by skill, hours per week and experience level. Use Clear filters to start again.' },
  { target: '#tour-results', title: 'Apply', text: 'Open a listing to read it in full. The Apply button on the listing page lets you send your PDF CV and a short note.' },
  { target: '#nav-tracker', title: 'Your tracker', text: 'My applications shows the status, deadline and follow-up date of everything you have applied to.' },
];

const HIGHLIGHT = ['ring-4', 'ring-primary', 'ring-offset-2', 'ring-offset-background', 'relative', 'z-[60]'];

export function GuidedTour({ storageKey }: { storageKey: string }) {
  const [step, setStep] = useState(-1);

  useEffect(() => {
    if (!localStorage.getItem(storageKey)) {
      const t = window.setTimeout(() => setStep(0), 600);
      return () => window.clearTimeout(t);
    }
  }, [storageKey]);

  useEffect(() => {
    if (step < 0) return;
    const el = document.querySelector(STEPS[step].target) as HTMLElement | null;
    if (!el) return;
    el.classList.add(...HIGHLIGHT);
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return () => el.classList.remove(...HIGHLIGHT);
  }, [step]);

  const finish = () => {
    localStorage.setItem(storageKey, 'done');
    setStep(-1);
  };

  if (step < 0) return null;
  const s = STEPS[step];
  return (
    <>
      <div className="fixed inset-0 z-[55] bg-black/40" aria-hidden="true" onClick={finish} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        className="fixed bottom-6 left-1/2 z-[70] w-[min(28rem,calc(100vw-2rem))] -translate-x-1/2 rounded-xl border bg-card p-5 shadow-2xl"
      >
        <div className="mb-2 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-muted-foreground">Quick tour, step {step + 1} of {STEPS.length}</p>
            <h2 id="tour-title" className="text-lg font-semibold">{s.title}</h2>
          </div>
          <Button variant="ghost" size="icon" onClick={finish} aria-label="Skip the tour">
            <X className="h-4 w-4" />
          </Button>
        </div>
        <p className="mb-4 text-sm text-muted-foreground">{s.text}</p>
        <div className="flex justify-between gap-2">
          <Button variant="ghost" onClick={finish}>Skip tour</Button>
          <div className="flex gap-2">
            {step > 0 && <Button variant="outline" onClick={() => setStep(step - 1)}>Back</Button>}
            {step < STEPS.length - 1 ? (
              <Button autoFocus onClick={() => setStep(step + 1)}>Next</Button>
            ) : (
              <Button autoFocus onClick={finish}>Finish</Button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
