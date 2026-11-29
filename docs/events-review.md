# Events review: FliHub, branch `events` (Opus, 29 Nov 2026)

**Verdict: MERGE.** No must-fix. Every way into FliHub records each call once, through core's one observer. Nothing a caller types gets
into the record except ids that pass a pattern check. A publish cannot slow or fail a call. The tests would fail if the hook were removed.
Reviewed `fde7d80` against `origin/main`.

## Counted myself
- **Routes:** 171 `router.*` routes in the code, plus `/api/openrpc.json`. All 171 have a table row, with no dead rows or duplicates
  (`routeTable.test.ts` scans every route file). 162 rows are verbs and 9 are not (3 video, 2 image, 3 developer pages, mic tick).
  The manifest's `x-routes` cover 161 of them; the 162nd is `/api/rpc`.
- **Verbs:** the manifest has 146. `assertEveryVerbEmits` proves all 146 emit (`report.verbs === methods.length`).
  ★: 7 verbs = c3 §4.3's 8 minus forced quit/restart, which has no route. Safe-marked params: 55 verbs, all ids with a
  pattern (`code`, `project`, `brand`, `video`, `id`). None is unpatterned or free text.
- **Literal vs `:param` overlap:** I checked every same-method pair. The only overlap is `query/projects/resolve` vs `/:code`,
  and the table's ordering by specificity agrees with the real mount order.
- **Ways in:**

| Way in | Records? |
|---|---|
| REST (every web route) | yes, in the front-door middleware, before the fence, CORS and the body error |
| JSON-RPC `/api/rpc` | yes, at the door per message (batches once per verb); a foreign-origin call is recorded at the table |
| Screen | yes: `fetch` sends `human:ui`. Image and video tags are not verbs |
| Socket.io | no client→server events (`ClientToServerEvents` is empty) |
| CLI / MCP / console | FliHub has none |
| Refusals | foreign origin (403), bad body (400) and handler refusals all record. Preflights, unknown paths and unknown verbs don't (by design, L2) |

- **Tests here:** shared 119 ✓, client 402 ✓, server 806 ✓ / 1 ✗. The one failure is `loopback.test.ts` "LAN refusal": it
  times out instead of getting ECONNREFUSED. That comes from this Mac's network; the branch doesn't touch `loopback.ts`.
  `api:check` ✓, typecheck ✓.

## Must-fix
None.

## Should-fix
1. `server/src/events/seam.ts:27`: any local process can send `human:ui` and be recorded as David, which goes against D7 ("human only
   with proof"). Fix: accept `human:*` only with the screen token once `control.json` exists. Until then, flag such calls as
   self-declared in the report.
2. Plan D2 / §3.2 asks for a pre-push hook, and there is none: no `.husky`, and `api:check` runs only inside `npm test`. Fix: add a
   pre-push hook that runs `npm run api:check`.
3. `server/src/events/seam.ts:120`: the router's `done` callback drops its error argument, so an undecodable URL that matches a row
   is not recorded. Fix: when `err` is set, record the matched row's verb with no ids, then call `next(err)`.

## Nit
- `seam.ts:132-139`: the body is now parsed before the origin fence, so a foreign page can make FliHub parse up to 10 MB before the
  403. Fix: skip parsing when `!isLoopbackOrigin(origin)` (the call is still recorded).
- `index.ts:472-500`: the flush on exit is wired to SIGINT and SIGTERM only. If nodemon restarts with SIGUSR2, up to about 1 s of
  queued events is lost. Fix: also handle `SIGUSR2` (`process.once`, then re-kill).
- `routeTable.ts:18`: the `video` pattern allows 21 kebab words, so a slug-shaped sentence passes as an id. Fix: tighten it to the
  real video-name length.
- `ids.trace` is whatever the caller sent, if it matches `[\w.:@-]{1,200}`. That is a core matter, not FliHub's. Fix: core could
  require a UUID or a `<app>-<uuid>` shape.

## Privacy
Only route-declared ids reach the observer (`idsOf`), and core checks each one again against its pattern and the 2,000-character cap.
The marker test (`assertUnsafeInputsNeverAppear`) passes, so free text, `because` and tokens are never recorded. The publisher and
`announce` send only to loopback. `forwardHeaders` sends ids and principal names, never tokens.

## Do the tests prove it?
Yes. "Hits every row once" would fail without the middleware, and the door-emit kit would fail without `record` in `router.ts:23`.
The source-order test fails if a router is put ahead of `installFrontDoor`. The publish-trouble kit runs against a down, slow and
failing service. One gap: the row test runs on a stubbed app, so the real `index.ts` wiring is proven only by that source-order check.
No test boots the real `index.ts`.
