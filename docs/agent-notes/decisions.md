---
status: moved verbatim from docs/AGENT-NOTES.md (topo-04, 13 Dec 2026)
---

# FliHub agent notes: Decisions worth knowing

- **Existing projects keep their layout; FliHub never migrates one.** FliStudio's
  `project.migrate-layout` does, on David's word only, and it refuses while FliHub has the project
  open. New projects are hub: `POST /api/projects` creates only the folder.
- **A refused open-contract launch keeps the previous project** (W3 F3a). Callers check `refused`
  before `context`. Don't "fix" this by clearing `activeProject`.
- **FliHub accepts plain folders as projects** (`membership: "folder"`) and never emits
  `not-a-project` or `video-not-found`. Adoption is FliStudio's job. Use only the shared
  `REFUSAL_CODES`, never an app-local code (Swagger decision 4).
- **Stage auto-detection stops at `recording` on purpose.** Later stages are human overrides in the
  global config. Don't infer stages from `final/` or edit folders.
- **Trash must stay visible and emptiable** (David, 2026-09-23). The header pill shows a count even
  at 0, and "?" when the folder can't be read, never a silent 0. What it counts must equal what
  empty removes.
- **The API is loopback-only** (`server/src/utils/loopback.ts`): 127.0.0.1 + ::1, and a 403 for any
  non-loopback browser Origin. The run token only proves a person; other calls need none. Don't reopen it
  to Tailscale: nothing remote uses it.
  Vite (5100) binds 127.0.0.1 too.
- **Cut, don't hide.** Relay, git sync and shadows are gone. B-roll (FR-161) and the FR-126 manifest
  are deprecated but still in the code. Don't extend either without David's ruling, and don't touch
  `recording-shadows/` handling until he rules.

