---
status: moved verbatim from docs/AGENT-NOTES.md (topo-04, 13 Dec 2026)
---

# FliHub agent notes: Call recording (every route is a verb)

- A new or changed route needs its row in `server/src/events/routeTable.ts`, then `npm run api`
  (`test/routeTable.test.ts` and `npm run api:check` fail otherwise; `.githooks/pre-push` runs the latter). A row says the verb, effect and, for ids only,
  where to read them. `star` means a person only, enforced at the front door. A verb with several routes
  needs `when` on all but its default, so `/api/rpc` can pick (`door/dispatch.ts`).
- `human:*` needs `Authorization: Bearer <token>` from `~/Library/Application Support/flihub/control.json`
  (new each start). The screen gets it from `GET /api/screen-token`. Bare callers are `agent:anonymous`.
  This stops casual claims, not a hostile program running as David: it can read the file.
- `installFrontDoor` (`events/seam.ts`) must stay ahead of every router. Don't add middleware that refuses before it.
- A call to another Fli app spreads `forwardHeaders()` into its headers.

- A call's event is written when it **answers**, with `ok` and `ms` (fli-core `observer.timed`); `error` is a code,
  never the route's message. A route that answers with a job id is timed to that answer, not to the job's end. A
  call that never answers, or one cut off by a restart, leaves no event. An answer already streaming when the
  caller leaves is recorded. A front-door refusal is recorded at once, with no `ms`.
