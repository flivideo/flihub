/**
 * nodemon restarts FliHub with SIGUSR2, which would kill it with events still queued. Flush them, then
 * send the signal again: the listener is `once`, so the second one ends the process as before.
 */
export function flushOnRestart(
  events: { flush(): Promise<boolean> },
  proc: Pick<NodeJS.Process, 'once' | 'kill' | 'pid'> = process
): void {
  proc.once('SIGUSR2', () => {
    const again = () => proc.kill(proc.pid, 'SIGUSR2');
    void events.flush().then(again, again);
  });
}
