/**
 * The screen names itself on every API call (`x-fli-principal: human:ui`), in one place, so FliHub's
 * call record shows David's clicks as his. What the screen reads by itself on a timer is named
 * `app:flihub-ui` instead (`hooks/usePolledQuery`). A caller that sends no name is anonymous.
 * Video and image tags cannot send headers; they are not verbs.
 */
import { API_URL } from '../config';

const HEADER = 'x-fli-principal';
export const SCREEN_PRINCIPAL = 'human:ui';
/** fli-core's `principalFor('poller', 'flihub')`; written out so the browser does not load core. */
export const POLL_PRINCIPAL = 'app:flihub-ui';
export const POLL_HEADERS: Record<string, string> = { [HEADER]: POLL_PRINCIPAL };

/** Whether an address is this FliHub's API: absolute on `apiUrl`, or the relative `/api/…`. */
export function isApiUrl(url: string, apiUrl: string): boolean {
  return url.startsWith(`${apiUrl}/api/`) || url.startsWith('/api/');
}

export function installScreenPrincipal(apiUrl: string = API_URL): void {
  const plain = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input);
    if (!isApiUrl(url, apiUrl)) return plain(input, init);
    const headers = new Headers(
      init?.headers ?? (input instanceof Request ? input.headers : undefined)
    );
    if (!headers.has(HEADER)) headers.set(HEADER, SCREEN_PRINCIPAL);
    return plain(input, { ...init, headers });
  };
}
