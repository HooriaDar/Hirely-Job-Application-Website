const SAVED_JOBS_KEY = 'hirely-saved-jobs';

export function getSavedJobIds() {
  try {
    const saved = localStorage.getItem(SAVED_JOBS_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function isJobSaved(jobId: string) {
  return getSavedJobIds().includes(jobId);
}

export function saveJob(jobId: string) {
  const savedJobIds = getSavedJobIds();
  if (!savedJobIds.includes(jobId)) {
    localStorage.setItem(SAVED_JOBS_KEY, JSON.stringify([...savedJobIds, jobId]));
  }
}

export function removeSavedJob(jobId: string) {
  const savedJobIds = getSavedJobIds().filter((id) => id !== jobId);
  localStorage.setItem(SAVED_JOBS_KEY, JSON.stringify(savedJobIds));
}
