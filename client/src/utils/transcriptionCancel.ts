// Cancel a queued transcription (David 2026-12-06: a stuck CrisperWhisper job, no way to stop it).
// FliTools cancels only a QUEUED edit-grade job; a running one is not interruptible. The button
// says which, so a disabled Cancel is never a mystery.
import type { FlitoolsJobRef, Pass2JobView } from '../../../shared/types';

export interface CancelState {
  can: boolean;
  /** Shown beside a disabled button (and as its tooltip), or as the enabled button's tooltip. */
  why: string;
}

/** A job still in FliHub's own queue: FliTools has not got it, so it can always go. */
export const FLIHUB_QUEUE_CANCEL: CancelState = {
  can: true,
  why: "Remove from FliHub's queue (FliTools has not got it yet)",
};

/** The active FliHub job: cancellable only while its FliTools job is still queued. */
export function activeCancelState(flitools: FlitoolsJobRef | undefined): CancelState {
  if (!flitools) return { can: false, why: 'Being handed to FliTools…' };
  if (flitools.status === 'queued') return { can: true, why: 'Cancel: FliTools has it queued, not running' };
  if (flitools.status === 'running') return { can: false, why: "Running in FliTools — a running job can't be stopped" };
  return { can: false, why: `Already ${flitools.status} in FliTools` };
}

/** A watched pass-2 (edit-grade) job in FliTools. */
export function pass2CancelState(job: Pick<Pass2JobView, 'status'>): CancelState {
  if (job.status === 'queued') return { can: true, why: 'Cancel the high-quality pass; the pass-1 transcript stays' };
  if (job.status === 'running') return { can: false, why: "Running in FliTools — a running job can't be stopped" };
  return { can: false, why: 'FliHub has not heard from FliTools about this job yet' };
}
