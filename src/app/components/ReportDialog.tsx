import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from './ui/dialog';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { CharCount, FieldError, FormError } from './common';
import { FieldErrors, post, toFieldErrors } from '../lib/api';
import { POST_REPORT_REASONS, REPORT_REASONS } from '../lib/format';

// REQ-F8-2 (listing reports) and REQ-F11-4 (discussion reports).
export function ReportDialog({
  open, onOpenChange, kind, targetId, onDone,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  kind: 'listing' | 'post';
  targetId: string;
  onDone?: () => void;
}) {
  const reasons = kind === 'listing' ? REPORT_REASONS : POST_REPORT_REASONS;
  const [reason, setReason] = useState('');
  const [comment, setComment] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setReason('');
      setComment('');
      setErrors({});
    }
  }, [open]);

  const submit = async () => {
    const errs: FieldErrors = {};
    if (!reason) errs.reason = 'Please pick a reason for your report.';
    if (kind === 'listing') {
      const c = comment.trim();
      if (c.length > 500) errs.comment = 'The comment can be at most 500 characters.';
      if (reason === 'Other' && c.length < 10) errs.comment = 'When the reason is "Other", please write a comment of at least 10 characters.';
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      if (kind === 'listing') await post(`/api/listings/${targetId}/report`, { reason, comment });
      else await post(`/api/posts/${targetId}/report`, { reason });
      toast.success('Thank you. Your report was sent to the administrator.');
      onOpenChange(false);
      onDone?.();
    } catch (err) {
      setErrors(toFieldErrors(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{kind === 'listing' ? 'Report this listing' : 'Report this post'}</DialogTitle>
          <DialogDescription>
            The administrator reviews every report. {kind === 'listing' && 'The employer never sees who reported it.'}
          </DialogDescription>
        </DialogHeader>
        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-medium">Reason</legend>
          {reasons.map((r) => (
            <label key={r} className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="radio"
                name="report-reason"
                value={r}
                checked={reason === r}
                onChange={() => setReason(r)}
                className="h-4 w-4 accent-[var(--primary)]"
              />
              {r}
            </label>
          ))}
          <FieldError message={errors.reason} />
        </fieldset>
        {kind === 'listing' && (
          <div className="space-y-2">
            <Label htmlFor="report-comment">Comment {reason === 'Other' ? '(required, at least 10 characters)' : '(optional)'}</Label>
            <Textarea id="report-comment" rows={3} value={comment} onChange={(e) => setComment(e.target.value)} />
            <CharCount value={comment} max={500} />
            <FieldError message={errors.comment} />
          </div>
        )}
        <FormError message={errors._form} />
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={busy}>
            Send report
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
