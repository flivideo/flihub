---
generated: 2026-09-27
generator: system-context
audience: agent
status: snapshot
commit: 442a78f
---

# FliHub — Agent Notes

Only what the code can't tell you. Everything here failed the derivation test on purpose. Dev-server,
Overmind, live-instrument and refusal rules are in `CLAUDE.md`; they are not repeated here.

## Schemas — use the mirror

- [`docs/schema-mirror.md`](schema-mirror.md) (+ `.json`) is generated from the code. It covers every
  type, zod schema and closed set, each with a `file:line`. Cite it and don't retype shapes.
  After a schema change, run the verify step. Exit 1 means regenerate. (Commands are in
  `docs/agent-comprehension-docs.md` in the flivideo suite repo, github.com/flivideo/flivideo.)
- The mirror records its root as `..` relative to the JSON, so verify works from any checkout. Never hand-edit
  the JSON or the `.md`; regenerate.
- The mirror has one gap: `ContextBodySchema` is built with `.partial()`, so it isn't expanded.
- `brands.json`, `~/.fli/machine.json`, `fli.studio.json`, the layout rule, video naming and
  `TRASH_FOLDER` are owned by `@flivideo/core` (github.com/flivideo/fli-core). FliHub reads them and writes none of
  them. Cite fli-core; don't restate it.

## Call recording (every route is a verb)

- A new or changed route needs its row in `server/src/events/routeTable.ts`, then `npm run api`
  (`test/routeTable.test.ts` and `npm run api:check` fail otherwise; `.githooks/pre-push` runs the latter). A row says the verb, effect and, for ids only,
  where to read them. `star` means a person only, enforced at the front door. A verb with several routes
  needs `when` on all but its default, so `/api/rpc` can pick (`door/dispatch.ts`).
- `human:*` needs `Authorization: Bearer <token>` from `~/Library/Application Support/flihub/control.json`
  (new each start). The screen gets it from `GET /api/screen-token`. Bare callers are `agent:anonymous`.
  This stops casual claims, not a hostile program running as David: it can read the file.
- `installFrontDoor` (`events/seam.ts`) must stay ahead of every router. Don't add middleware that refuses before it.
- A call to another Fli app spreads `forwardHeaders()` into its headers.

## Tooling

- Use npm workspaces; `package-lock.json` is the only lockfile.
- `npm test` (root, or `-w client` / `-w server`) is a one-shot `vitest run` that exits. For watch
  mode use `npm run test:watch -w <workspace>`. `server/vitest.config.ts` collects only `src/**/*.test.ts`: a stale
  `server/dist/` would otherwise double the count.
- CI (`.github/workflows/ci.yml`) runs lint, format check, type check and tests on every push to main,
  each step even when an earlier one is red. Lint, type check and tests gate the run. The format check is
  shown but does not fail it until the 381-file reformat lands (NFR-173). `npm ci` works there: the old
  note that it could not fetch fli-core was wrong by 2026-12-07.
- After bumping the fli-core pin, run
  `npm install @flivideo/core@github:flivideo/fli-core#vX -w server -w shared`, then check that
  `package-lock.json` resolves to the tag's commit. A plain `npm install` kept the old lock entry
  (observed twice, 2026-09-22).
- **Never commit tsc output next to a `.ts` source.** Vite loads `vite.config.js` before the `.ts`, and
  vitest loads `shared/*.js` before the `.ts`. Both did, and both bit us (Vite stayed on 0.0.0.0). They
  were removed on 2026-09-23 and are now gitignored; `client/tsconfig.node.json` emits to `node_modules/.tmp`.
- Lint has 0 errors and 20 warnings (2026-12-07). The bar is no errors and no new warnings.
- **Don't edit the main checkout while David's FliHub is running.** nodemon recycles the server on any
  `server/src` change, and Vite HMR pushes client edits into his open tab. Work in a git worktree,
  push with `git push origin HEAD:main`, and tell him the pull-and-restart line. It is
  `git pull && npm install && overmind restart server`; drop `npm install` when no dependency changed.

## Pitfalls

- **Never join `'recordings'` or `'recording-transcripts'` yourself.** Use
  `getProjectPaths(projectDir)`, which delegates to fli-core's `projectLayoutSync`. To go from a
  recording back to its project, use `projectDirFromRecordingPath`; `indexOf('recordings')` returns
  `<project>/hub`. A missed site fails silently: the project just looks empty.
- **A new `Config` field that FliHub changes needs three edits** or the change never reaches disk:
  - the `POST /api/config` destructure in `server/src/routes/index.ts`;
  - the `updateConfig` copy list in `server/src/index.ts`;
  - `toSave` and `MANAGED_KEYS` in `saveConfig` in `server/src/config/configManager.ts`.

  Since AUD-02 (7 Dec 2026) a save keeps every field on disk it does not manage (`diskThresholds`,
  `whisper*`, unknown fields), so nothing is lost, but an in-memory change to one is not saved either.
  An unreadable `config.json` is never saved over: FliHub runs on defaults and every save is refused
  with a reason naming the file until it is fixed and FliHub restarted. A new `ProjectState` field needs the same treatment in `writeProjectState()`. A new
  `RecordingState` field also has to be added to `isEmptyRecordingState` in `projectState.ts`, the one
  "is this entry empty?" list every setter uses. Otherwise un-parking a take deletes the whole entry,
  new field included. `aspectWarning` hit this on 2026-09-23.
- **Change a segment number only through `POST /api/segments/op`** (`utils/segmentOps.ts`, CT-0107).
  It refuses while a FliCut cut or the FliStudio cut draft names the take: they point at takes by
  path, so a renumber makes them play the wrong take. It also journals each change for undo in
  `.flihub-segment-journal.json`. The older paths (`/api/rename` Seq, `manage.ts` renumber) have
  neither guard nor journal.
- **Mount order decides which router owns a route.** `projects.ts`, `hold.ts` and `storage.ts` all
  mount on `/api/projects`. A duplicate path is silently answered by the first router mounted (that is how
  the old copy-only Hold hid the new one until 2026-12-01). Per-router tests can't see this, so test through
  the real server, as `test/holdDelete.test.ts` does (`FLIHUB_STATE_DIR` + temp `HOME`).
- **Hold deletes local files and is switched off for real projects** until David says otherwise: it runs only
  on a `throwaway` folder holding `.flihub-allow-hold-delete` (`utils/holdDeleteGuard.ts`). Don't lift
  the guard without his word.
- **Two `:code` resolvers.** Legacy routes use `projectResolver.ts`: prefix match, first
  alphabetical, never ambiguous. `/api/context` uses fli-core: whole code only, 409 when ambiguous.
- **Probing the API can move real data.** `hold`, `archive`, `batch-offload`, `DELETE /:code/local`
  and `DELETE /:code/trash` all act on `/Users/davidcruwys/dev/video-projects/` and the T7. Probe
  in-process instead: mount the routers on a throwaway Express app with a temp-dir config, and use
  supertest.
- **`machineRole` is read by nothing.** Its only consumers, RelayTool and SyncTool, were removed on
  2026-09-22. It is still saved and shown in Config.
- **Promotion always writes `.mov`** (`buildRecordingFilename`), even though the watcher accepts
  `.mp4`. Don't "fix" extensions in a downstream tool.
- **Chapters are derived three ways**: client `NN-` grouping, the final-SRT query, and POEM WUI
  filenames. Grep all three before changing anything called "chapter".
- **Two transcript `.json` shapes coexist.** Old FliHub whisper output is segment-level with no
  `words`. FliTools writes `flitools.transcript/<n>` (words + `health`). Check `schema` before reading.
- **`<transcripts>/engines/` holds FliTools' per-engine copies** (`<base>.<engine>.<ext>`). FliHub reads
  only the plain `<base>.*` files, but anything that moves a take must carry them
  (`engineCopiesFor` in `utils/transcriptFiles.ts`), or they stay behind under a freed name.

## Decisions worth knowing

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

## Scope limits

- Does NOT write `fli.studio.json`, `brands.json` or any `fli.<app>…json` decision file.
- Does NOT sync machines, generate chapter videos (410) or generate shadows.
- Does NOT rename or move projects. A project's identity is its folder name.
- Does NOT transcribe. FliTools (:7161) is the only transcriber (B584, David 2026-09-27). FliHub queues,
  calls it (`utils/flitoolsClient.ts`), and shows `health.suspect`. `whisper*` config and
  `glingDictionary` no longer reach any engine; words come from the suite word store in FliTools.

## Before you design a fix

Read `docs/rebuild-2026/requirements-archaeology-2026-09.md` first. It lists the known defects with
file:line references, and the queue of recommendations still waiting on David. Don't action
anything in that queue unasked.

---

Deep comprehension narrative for humans: [SYSTEM.md](./SYSTEM.md) — not loaded into agent context.

## Before you build: look in fli-core first

look-first: this app depends on `@flivideo/core` (fli-core). Before writing anything another Fli app might also need
(a FliTools client or door, a schema, a settings file, a key/help table, a note or capture gesture, a word list, an
error or refusal table, a machines list, a log or gaps file), check fli-core's index:
`/Users/davidcruwys/dev/ad/flivideo/fli-core/README.md` §"What is in it" and `docs/api-reference.md` (in an install:
`node_modules/@flivideo/core/README.md`). FliStudio's `extension-core` is the second shared home, for extension UI.
- It is there: use it. If it is awkward or too narrow, widen it in fli-core, not here.
- It is not there but another Fli app has it: move it into fli-core, then use it.
- Only then build it here, and say in the file header why it is app-local.
Why: the shared-drift review (6 Dec 2026) found the same idea built 2-5 times across the suite (FliTools clients,
the colour door, note capture, help tables, filler lists). Report:
`/Users/davidcruwys/dev/ad/brains/openrig/rigs/exec/flivideo/pages/shared-drift/report.md`
