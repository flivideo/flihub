# FliHub records every call (29 Nov 2026, branch `events`)

## What changed
- `@flivideo/core` 0.42.0 → 0.48.0 (client, server, shared).
- One route table (`server/src/events/routeTable.ts`) and one middleware in front of all routes (`events/seam.ts`): decides the caller, calls `observer.called`, then the fence and handlers run as before. `/api/rpc` records in the door.
- Manifest `api/openrpc.json`, made from the table, served at `GET /api/openrpc.json`; `npm run api` / `api:check` (also a test, so inside `npm test`, and in `.githooks/pre-push`, switched on by `npm install`). `announce` after the port opens.
- The screen sends `human:ui` (`client/src/utils/screenPrincipal.ts`), and `app:flihub-ui` for its own timed reads (`client/src/hooks/usePolledQuery.ts`; use it, not `refetchInterval`); no name or a bad one → `agent:anonymous`.
- FliTools and FliStudio calls carry `x-fli-trace` / `x-fli-on-behalf-of`; a queued transcription keeps its own caller's.

## Coverage
- Routes: 171. Recorded: **162**. Not verbs: 9 (3 video, 2 image bytes, 3 developer pages, mic tick). Preflights are not calls.
- Manifest verbs: **146**, each proven to emit once. Door `/api/rpc` still runs only 2 (`system.describe`, `system.status`).
- Verbs with recordable ids: 55 (`code`, `brand`, `project`, `video`, mic session `id`), each shape-checked.

## Tests (M2)
- shared 119 ✓ · client 402 ✓ · server 819 ✓, 1 skipped, **1 fails here and on untouched main** (`loopback` LAN refusal gets a timeout).
- Server runs also drop 0–2 other, changing tests (main does too). Likely cause in `docs/kdd/learnings.md`; new tests avoid it.
- typecheck ✓ · build ✓ · api:check ✓ · schema mirror ✓ · lint: 12 errors + 20 warnings, same count as main. `format:check` is red on main.
- Live boot on a free port with a stand-in receiver: announce and events arrived. Not tried: the real FliTools service, Tool Trail, the screen in a browser.

## Limits
- ★ (7 verbs; the 8th, forced quit/restart, has no route) is **declared, not enforced**. **Every caller name is self-declared, `human:*` included**: any local process can send `human:ui`. The manifest says so (`x-principal-proof`). A screen token waits for `control.json`.
- Most routes act on the open project and carry no id, so their events name none.
- Not recorded: unknown paths, `/api/rpc` bad JSON or unknown method, a foreign page's door call over 16 kB. An undecodable URL records its verb with no ids. Events are lost past the 1,000 queue.
- `ids.trace` is kept as sent (up to 200 safe characters); tightening it is fli-core's call. Video names over 6 words or 48 characters are not recorded (the call is).
- Background FliTools pass-2 checks send no trace; POEM and YLO get no trace headers.
- **Behaviour change:** a word added by an unnamed caller is now stamped `agent:anonymous`, not `human:ui`.
- Old Hold route unchanged; the table calls it `storage.hold`. Seen in passing (code reading): the screen's delete-subfolder uses a relative URL (port 5100, no proxy), and `useEditApi` calls `/api/export/*`, which has no server route.
## See events live
After merge: `git pull && npm install && overmind restart server`, reload the screen. With FliTools' event service up: `curl '127.0.0.1:7162/events?after=0'`, look for `"owner":"flihub"`, or open Tool Trail.
