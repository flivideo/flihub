import { describe, it, expect } from 'vitest';
import { activeCancelState, pass2CancelState, FLIHUB_QUEUE_CANCEL } from '../utils/transcriptionCancel';

describe('Cancel button state (David 2026-12-06)', () => {
  it("FliHub's own queue: always cancellable, FliTools has not got it", () => {
    expect(FLIHUB_QUEUE_CANCEL.can).toBe(true);
  });
  it('active job: only while FliTools has it queued; running says why', () => {
    expect(activeCancelState({ jobId: 'j', status: 'queued', phase: 'waiting for memory' }).can).toBe(true);
    const running = activeCancelState({ jobId: 'j', status: 'running' });
    expect(running).toEqual({ can: false, why: "Running in FliTools — a running job can't be stopped" });
    expect(activeCancelState(undefined)).toMatchObject({ can: false, why: 'Being handed to FliTools…' });
    expect(activeCancelState({ jobId: 'j', status: 'done' }).can).toBe(false);
  });
  it('pass 2: queued can go; running and not-yet-seen say why', () => {
    expect(pass2CancelState({ status: 'queued' }).can).toBe(true);
    expect(pass2CancelState({ status: 'running' }).why).toContain("can't be stopped");
    expect(pass2CancelState({ status: 'unknown' })).toMatchObject({ can: false });
  });
});
