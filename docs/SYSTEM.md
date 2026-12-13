---
generated: 2026-12-13
generator: system-context
audience: human
status: snapshot
commit: 6dfef18
sources:
  - README.md
  - CLAUDE.md
  - package.json
  - api/openrpc.json
  - docs/schema-mirror.md
  - docs/rebuild-2026/NORTH-STAR.md
  - docs/door-standard-report.md
  - shared/paths.ts
  - shared/naming.ts
  - shared/contextSchemas.ts
  - server/src/index.ts
  - server/src/watcher.ts
  - server/src/config/configManager.ts
  - server/src/utils/openContext.ts
  - server/src/utils/projectResolver.ts
  - server/src/utils/aspectCheck.ts
  - server/src/utils/holdUtils.ts
  - server/src/utils/safeDelete.ts
  - server/src/routes/transcriptions.ts
  - server/src/routes/storage.ts
  - server/src/routes/hold.ts
  - server/src/events/routeTable.ts
  - server/src/door/dispatch.ts
  - server/src/door/control.ts
  - bin/flihub
  - scripts/app.sh
regenerate: "Run /dev-team:system-context in the repo root; gate: scripts/check_context.py"
---

# FliHub — System Context

Part of the FliVideo flow: ~/dev/ad/brains/flivideo/FLOW.md

What FliHub is today. Agents load [AGENT-NOTES.md](./AGENT-NOTES.md) instead of this page. Types and closed sets are in
the generated [schema-mirror.md](./schema-mirror.md); this page names them and does not retype them.

## Purpose

FliHub is the watcher behind the recording app (Ecamm Live). The moment a take lands in the watched folder it is queued;
the creator picks the takes worth keeping and promotes each into the active video project under a chapter and sequence
filename. Transcription, assets, trash and storage moves happen around that promoted file. It is a single-user,
local-first tool, and the capture end of the FliVideo suite. The founding sentence and scope rule are in
[NORTH-STAR.md](./rebuild-2026/NORTH-STAR.md); the rebuild it describes has run in place, as cuts and contract adoptions.

## Core Abstractions

- **The pending take.** A `.mov` or `.mp4` in the watch folder, held only in memory (`pendingFiles`) and re-sent to
  every connecting socket. It has no identity until promoted. *Discard* only drops it from the map, so it reappears after
  a restart (the watcher scans existing files); *Trash* is the verb that moves the file, into the project's `-trash/`.
- **The recording is its filename**, in a folder chosen by the project's layout. Promotion moves the file in as
  `{chapter}-{sequence}-{name}-{TAGS}.mov` (`NAMING_RULES`, strict to create, lenient to parse). Chapters, sequences and
  tags are derived from filenames. Per-recording flags and per-project metadata live in the project's
  `.flihub-state.json` (`ProjectState`).
- **The project layout: hub or legacy.** Every path to recordings or transcripts comes from `getProjectPaths`, which asks
  `@flivideo/core`'s layout rule: `hub/recordings/` means hub, a top-level `recordings/` means legacy, anything empty or
  missing means hub. FliHub detects the layout and never migrates one; that is FliStudio's job.
- **The project is a folder name under a brand root.** Brands come from the shared brands file, roots from fli-core.
  FliHub reads `brands.json`, the machine override and `fli.studio.json`, and writes none of them. Two resolvers coexist
  on purpose: the legacy `:code` prefix resolver and the open-contract resolver (see Constraints).
- **Storage lanes.** Local disk, an external drive's HOLDING (heavy subfolders moved out, shell kept local) and
  PUBLISHED (whole folder archived). Transcripts are never held. `-trash/` is also a place bytes sit.
- **The door.** Every route is recorded as a named verb in one route table, and every verb is callable on `POST /api/rpc`
  as well as on its web route. Callers name themselves in `x-fli-principal`; a `human:*` claim needs the per-launch token
  in the app's `control.json`. The 148 methods in `api/openrpc.json` come from that table (count source: the suite
  roll-up, `brains/video-as-code/flivideo-suite-rollup.md`). Person-only verbs (the star in the table) include every
  route that deletes local or held copies.

## Key Workflows

### Record, promote, transcribe
1. The take is written to the watch folder. chokidar waits for the write to finish, probes duration with ffprobe and
   emits `file:new`; it shows in **Incoming**. A background probe compares it with the project's declared aspect and
   warns loudly on a mismatch (it never blocks).
2. The creator picks a chapter and a name (the next sequence is suggested) and promotes it: the file is moved into the
   layout's recordings folder and the rename goes on an in-memory undo list. **Rename · Keep** leaves the other incoming
   files; **Rename · Discard** trashes them. The B-roll button instead registers a copy with FliStudio's B-roll Pilot.
3. Recordings are queued for transcription. One in-process worker submits each to the **FliTools** service on loopback
   and waits; FliHub runs no Whisper itself. Progress streams as `transcription:*` socket events.
4. Recordings and Watch show the transcript against the video; the transcript-synced player is the surface the product
   is proudest of.

### Point FliHub at a brand and project (the open contract)
1. Three doors: the picker, launch arguments (`./start.sh --brand .. --project .. [--video <kebab>]` or `FLIVIDEO_*`), and
   `POST /api/context`. The last two share one `applyContext`, which resolves through fli-core and then calls the same
   `updateConfig` a UI pick uses.
2. A refusal uses the shared vocabulary and **keeps the previous project open**; callers check `refused` before trusting
   `context`. FliHub never sends `not-a-project` or `video-not-found`: a plain folder is accepted as `membership: "folder"`.

### Free disk: trash, hold, archive, restore
1. The header trash pill shows the project's `-trash/` count and size, and empties it behind a multi-step guard.
2. The Storage panel offers Hold, Restore, Archive, Unarchive and Archive-from-held, copied with rsync (excluding
   `-trash/`) and verified before anything local is deleted. Hold deletes the heavy local files, is person-only, and runs
   only on a folder explicitly allowed for it (see the door-standard report). Moves refuse when the drive is not mounted.

### Drive it from a terminal
1. `bin/flihub help [family [verb]]` lists verbs from the running app's manifest; `bin/flihub system status` calls one
   (a shortcut onto fli-core's `fli flihub`). Exit 0 ok, 1 refused, 2 usage, 3 not running.

## Design Decisions

- **The filesystem is the database.** Everything is derived by reading directories per request. *Rejected*: SQLite or a
  sidecar per file, because files must stay legible in Finder and on other machines. *Cost*: silence; a mis-pointed or
  archived root and a path that skipped the layout all read as "empty".
- **The layout rule lives in fli-core**, so FliHub and FliStudio can never disagree about where a project's takes are.
- **Detect the layout, don't migrate it.** *Rejected*: migrating on upgrade, which would move files on a live machine.
  *Cost*: every consumer reads both layouts permanently.
- **One `applyContext` for every way into a project**, so the doors cannot drift apart; a refused launch keeps the
  previous project rather than wipe a saved pick.
- **Cut rather than hide.** Relay collaboration and git sync were deleted, not feature-flagged: a permanently-false guard
  still reads as a possible refusal.
- **One transcriber for the suite.** FliTools chooses the engine; FliHub keeps no second one.
- **Every route is a verb, recorded once at the front door**, so a call is traceable and person-only verbs are enforced
  before any router runs.

## Non-obvious Constraints

- **Stage never advances by itself.** Stages past `recording` are manual overrides in the global config keyed by folder
  name; they do not travel with an archived or copied project.
- **Three allowlists guard config**, and `writeProjectState()` is another: a field survives a save only if every one
  names it. See [AGENT-NOTES](./AGENT-NOTES.md).
- **Two resolvers differ.** The `:code` routes take the first alphabetical prefix match; `/api/context` takes the whole
  code or refuses an ambiguous one with a 409.
- **Promotion always writes `.mov`**, though the watcher also accepts `.mp4`.
- **The server kills whatever holds its port on startup**, so a stray dev server can take down the supervised one.
- **Two brand listers disagree**: the UI lists unregistered `v-*` folders too; the open-contract doors know only the
  brands file, so such a brand is refused `unknown-brand` by `POST /api/context`.
- **Empty-trash unlinks only top-level files** and reports nested ones separately, so the pill never claims empty while
  bytes remain.

## Expert Mental Model

- **Ask "which layout?" before "which folder?"** A literal `'recordings'` in a path is a bug waiting for the next hub
  project; only `getProjectPaths` knows.
- **Ask "which resolver?" before "which project?"**
- **A green response is not proof the work happened.** A skip, veto or refusal must say which it was; the trash pill
  shows "?" rather than 0 when it cannot read the folder.
- **The query layer describes the model; it is not derived from it.** `/api/query/*` is hand-built. Trust the schema
  mirror, the route table and the routers.
- **Capabilities are leaving FliHub, not arriving.** Relay, git sync, transcription, layout and naming rules and trash
  zones moved out or were cut. A change that makes FliHub own more should be questioned against the scope rule.

## Scope Limits

- Does NOT edit video; FliCut, FliEdit and external editors do. It never writes into edit folders.
- Does NOT sync machines (relay and git sync were removed) and does NOT publish; the final upload is manual.
- Does NOT migrate a project between layouts (FliStudio's `project.migrate-layout`).
- Does NOT own project identity: `fli.studio.json` is FliStudio's, read through fli-core.
- Does NOT transcribe (FliTools) and does NOT make chapter videos (`POST /api/chapters/generate` answers 410).
- Does NOT rename or move projects; identity is the folder name.

## Failure Modes

- **A hub project shows 0 recordings or no transcript in one view but not another.** Some code path joined
  `recordings` by hand instead of using `getProjectPaths`; nothing errors.
- **A new project-state field vanishes after an unrelated write.** It was missing from the `writeProjectState()` allowlist.
- **Whisper settings do nothing.** They are unused fields; the engine is chosen in FliTools.
- **Transcripts never arrive.** FliTools is not running on its loopback port; nothing else transcribes.
- **A short code opens the wrong project** on the legacy query routes: prefix match, alphabetical order, no ambiguity error.
- **Restoring a held project into a migrated one hides its takes**: a restore recreates a top-level `recordings/` that the
  layout rule ignores. FliStudio's migrate tool refuses a project that has a held copy.
- **Test counts look doubled** when a stale `server/dist/` is collected; see AGENT-NOTES.
