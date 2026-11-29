/**
 * The one way the screen reads on a timer. A timer tick is FliHub's screen asking by itself, so it
 * names itself `app:flihub-ui`; every other fetch of the same query (opening the screen, a click, the
 * refetch after a change) stays `human:ui`. Use this instead of `refetchInterval`, which cannot say
 * why it fetched. Reads only.
 */
import { useEffect, useRef } from 'react';
import {
  focusManager,
  useQuery,
  useQueryClient,
  type QueryKey,
  type UseQueryOptions,
  type UseQueryResult,
} from '@tanstack/react-query';
import { POLL_HEADERS } from '../utils/screenPrincipal';

type Options<T> = Omit<UseQueryOptions<T, Error, T, QueryKey>, 'queryFn' | 'refetchInterval'> & {
  /** Pass `init` to the `fetch`: on a timer tick it carries the timer's name. */
  queryFn: (init: RequestInit) => Promise<T>;
  /** Milliseconds between ticks; a function may stop them (`false`) based on the latest data. */
  pollMs: number | ((data: T | undefined) => number | false);
};

export function usePolledQuery<T>({
  queryFn,
  pollMs,
  ...options
}: Options<T>): UseQueryResult<T, Error> {
  const client = useQueryClient();
  /** True only while the timer is starting a fetch. */
  const ticking = useRef(false);
  /** Whether the fetch now running was started by the timer; its retries keep the same name. */
  const timed = useRef(false);

  const query = useQuery<T, Error, T, QueryKey>({
    ...options,
    queryFn: () => {
      const retry = (client.getQueryState(options.queryKey)?.fetchFailureCount ?? 0) > 0;
      if (!retry) timed.current = ticking.current;
      return queryFn(timed.current ? { headers: POLL_HEADERS } : {});
    },
  });

  const { refetch } = query;
  const every = typeof pollMs === 'function' ? pollMs(query.data) : pollMs;
  const enabled = options.enabled !== false;
  const key = JSON.stringify(options.queryKey);

  useEffect(() => {
    if (!enabled || every === false) return;
    const timer = setInterval(() => {
      if (!focusManager.isFocused()) return; // as refetchInterval: a hidden window does not poll
      ticking.current = true;
      // The query function starts inside this call. A fetch already running is left alone.
      void refetch({ cancelRefetch: false });
      ticking.current = false;
    }, every);
    return () => clearInterval(timer);
    // The key restarts the clock when the screen turns to something else.
  }, [enabled, every, refetch, key]);

  return query;
}
