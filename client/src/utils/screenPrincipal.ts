/**
 * The screen names itself on every API call (`x-fli-principal: human:ui`), in one place, so FliHub's
 * call record shows David's clicks as his, and proves it: the server takes `human:*` only with this
 * run's token, which it gives to its own screen at `/api/screen-token`. What the screen reads by itself
 * on a timer is named `app:flihub-ui` (`hooks/usePolledQuery`) and needs no proof. A caller that sends
 * no name is anonymous. Video and image tags cannot send headers; they are not verbs.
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
  /** The token in use, asked for once; forgotten when it fails or stops being accepted. */
  let held: Promise<string | null> | null = null;

  const askToken = (): Promise<string | null> => {
    const asked: Promise<string | null> = plain(`${apiUrl}/api/screen-token`, { cache: 'no-store' })
      .then(async (res) => {
        const token = res.ok ? ((await res.json()) as { token?: unknown }).token : null;
        return typeof token === 'string' ? token : null;
      })
      .catch(() => null)
      .then((token) => {
        if (token === null && held === asked) held = null;
        return token;
      });
    return asked;
  };
  const currentToken = () => (held ??= askToken());

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input);
    if (!isApiUrl(url, apiUrl)) return plain(input, init);
    const headers = new Headers(
      init?.headers ?? (input instanceof Request ? input.headers : undefined)
    );
    if (!headers.has(HEADER)) headers.set(HEADER, SCREEN_PRINCIPAL);
    // The token goes only to the API's own address, and only to back up a claim to be a person.
    if (!url.startsWith(`${apiUrl}/api/`) || !headers.get(HEADER)!.startsWith('human')) {
      return plain(input, { ...init, headers });
    }
    const send = (token: string | null) => {
      const sent = new Headers(headers);
      if (token) sent.set('authorization', `Bearer ${token}`);
      return plain(input, { ...init, headers: sent });
    };
    const using = currentToken();
    const token = await using;
    const answer = await send(token);
    if (answer.status !== 401 && answer.status !== 403) return answer;
    // The server restarted and made a new token: such a call was refused before it did anything.
    if (held === using) held = null;
    const fresh = await currentToken();
    return fresh && fresh !== token ? send(fresh) : answer;
  };
}
