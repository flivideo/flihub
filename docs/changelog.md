# Changelog

Track what was implemented, fixed, or changed and when.

**Archive:** Pre-2026 entries moved to `archive/changelog-2025-q4.md`

---

## Takes can move to another project, with undo (2026-12-29)

On Recordings, a take's row has **Move to project…**, and ticked takes have **Move N takes to project…**
(shift-click ticks a run). The dialog shows each new name before anything happens. Takes go in as new
chapters after the target's last, or, when they come from one chapter, into a chapter as the next take.
Transcripts, images and the take's marks go with it. By command: `take.move`, `take.move.undo`,
`take.move.list`.

A file is moved by giving it its new name and then dropping the old one: never a copy, never a delete,
never onto an existing file. The plan is written to `~/.flihub/moves/` first, so a move cut short by a
kill shows on screen with Undo. A move is refused, changing nothing, for a take used by a `fli.cut`,
`fli.edit`, FliStudio cut draft or the edit manifest; a held, archived or half-copied project; a take
still being written or transcribed; another brand or another drive; or a name the target already uses.

A chapter's title goes with it when the whole chapter moves; if a title stays behind, the dialog says so.
Delete project is refused while takes are moving. If FliHub doesn't answer, the screen says some takes may
have moved. A refusal can be checked again from the dialog.

Segment changes now also refuse a take used by a `fli.edit` or the FliStudio draft in `.cache/`.

---

## A project may be on this Mac and on PUBLISHED at once, and every stopped job can be finished (2026-12-29)

After Unarchive a project no longer shows as Degraded: Storage says the archive copy is kept, and Archive again
updates it (older and removed files move to `-archive-older/`) and frees the Mac.

An Archive, Unarchive or delete that stops part way is now named and finished by pressing the button again. Hidden
markers in the project folders (`.flihub-archiving`, `.flihub-unarchiving`, `.flihub-removing`) say what was under
way. Hold and batch offload refuse a project that is not on this Mac or that already has an archive copy.
Opening a project from the list always asks the server, so a switch made in another window is not missed.

Archive copies with `rsync --delete-after`: with `--delete` and `--backup`, rsync 3.4 could fail part way.

---

## A project copy is deleted only when every file is proved to be in the other copy (2026-12-28)

Archive, Archive from held, Hold, Delete local, Delete holding and batch delete local fingerprint (SHA-256)
every file on both sides first, and check again just before deleting (`server/src/utils/provenCopy.ts`).
They used to compare file counts, or counts and sizes, and Archive left `-trash/` and `s3-staging/` behind.
Those folders now travel everywhere. Archive from held is back on.

On the exFAT drive, macOS lists an accented name in a different spelling from the one a delete needs, so
names are matched and removed across both spellings.

The other copy is written through to its drive before anything goes. One removal runs at a time, and each file is
looked at once more, on both sides, just before it goes: a file that arrives or changes meanwhile stops it.
Archive never writes over a published copy it can't read, and Restore never writes over a file that is here.

---

## Four saves refuse a missing input (2026-12-22)

`asset.prompt.save`, `words.add` (a name), `chapter.override.set` and `poem.brand.set` replaced saved
text when an input was left out, and reported success. Each now answers 400 naming the input, and
sending it empty still clears. "Remember for this video" sends `merge`, so saved mishearings are kept.

---

## Every verb lists its inputs (2026-12-22)

The manifest listed only address parts and ids, so `fli` sent other inputs unchecked, or refused them
as "no flag" on a verb that listed an id (`project.priority.set` could not be used with flags). Every
route row now declares `inputs`, and `server/src/test/manifestInputs.test.ts` reads the handlers and
fails when the two differ either way. Web routes and the door are unchanged: the door still checks nothing.

---

## 2026-11-02 — FR-177 (branch `broll-register`, unmerged)

B-roll button now registers the take with B-Roll Pilot (`broll.register`, place copy) instead of moving to `b-roll/`; refusals toasted; original goes to `-trash/` only after the registered copy is verified. See `prd/fr-177-broll-button-registers-with-broll-pilot.md`.

---

## Quick Summary - 2026-01-06

**Completed:** FR-5, FR-8, FR-9, FR-10, FR-11, FR-12, FR-13, FR-14, FR-15, FR-16, FR-17, FR-18, FR-19, FR-20, FR-21, FR-22, FR-23, FR-24, FR-25, FR-26, FR-27, FR-28, FR-29, FR-30, FR-32, FR-33, FR-35, FR-36 through FR-78, FR-80, FR-82, FR-83, FR-84, FR-87, FR-88, FR-90, FR-91, FR-92, FR-94, FR-105, FR-106, FR-107, FR-108, FR-109, FR-110, FR-111, FR-112, FR-113, FR-114 (Phase 1), FR-115, FR-116, FR-117, FR-118, FR-119, FR-120, FR-121, FR-122, FR-123, FR-124, FR-125, FR-126, FR-127, FR-128, FR-130, FR-136 (Core), FR-137, FR-73, FR-54 (discovered), FR-69 (discovered), FR-80 (discovered), NFR-1, NFR-2, NFR-3, NFR-4, NFR-5, NFR-6, NFR-7, NFR-8, NFR-79, NFR-85, NFR-87

**Still Open:** FR-31 (DAM Integration), FR-34 Phase 3 (Algorithm improvements), FR-89 (Cross-Platform Path Support), FR-93 (Project Name Shows Full Path on Windows), FR-114 (Phases 2-3), FR-132 (Dual Transcription), FR-133/134/135 (Manage panel enhancements), FR-139 (Folders Tool), NFR-65/66/67/68 (Tech Debt), NFR-81 (Future), NFR-86 (Git Leak Detection), UX Improvements

---

## Delete closes up the chapter (2026-10-08, D07-UAT-1, CT-0107 R5)

The Recordings **Delete** button still called the FR-156 trash path, so deleting 02-2 of 02-1..02-4
left a gap (02-1, 02-3, 02-4), wrote no journal entry, and "Undo segment change" then reverted an
older op. Delete now goes through the guarded segment op in mode `delete`: later segments close up,
the change is journalled, and Undo reverts THIS delete. The confirmation is built from a new
read-only `POST /api/segments/preview` (same plan and guards as `/op`, nothing moves), so it lists
exactly what goes to `-trash/` and each `old → new` rename, and a refusal (a later take is
transcribing or used by a cut) is shown before anything is confirmed. FR-156's plain trash stays only
where there is nothing to close up: another take shares the segment number, or the name isn't a
segment name; that dialog says nothing is renumbered and Undo won't bring it back. Flow lives in
`client/src/components/shared/RecordingDelete.tsx`; UI test `client/src/test/recordingDelete.test.tsx`
drives the real row, dialog and Undo button against the real segment router on a temp project.

---

## Sound holes — flag digital-zero dropouts when a take lands (2026-10-04, D01 editing pass item 5)

Several d01 takes had stretches inside speech where the audio drops to digital zero (−90…−110 dB,
0.1–0.7 s, instant on/off) and chops words, e.g. `03-4-flistudio.mov` 12.30→12.97 s chops "we".
The likely cause is Ecamm recording from `KrispAudioDeviceMic`. `server/src/utils/soundHoles.ts`
streams the take's audio through ffmpeg (16 kHz mono, 10 ms RMS windows) and flags a hole when a
run below −75 dB with a median of −90 dB or lower lasts 0.1–0.7 s, sits inside the take, and has
speech (≥ −50 dB) within 30 ms of one edge. A zeroed pause with room tone on both sides chops no
word and isn't flagged. The check runs at ingest (Incoming card line plus a 30 s toast via
`file:sound-holes`), carries onto the recording at promotion (`RecordingState.soundHoles`), and is
backfilled in the background for any listed recording that has no check, so existing projects get
it too. The Recordings row shows a pink `🔇 N sound holes` chip; its tooltip lists each time. An
unchecked take shows `♪ checking` and an unreadable one shows `♪ not checked`, so neither can pass
for clean. The check only reports: FliHub has no audio cleanup step. Measured on d01: 9 of 20 Ecamm
takes are flagged. The 13 DJI camera files flag 0, as expected if Krisp is the cause.

## Hub layout — read `hub/recordings` + `hub/transcripts` (2026-09-22)

David ruled that FliHub's own folders move under `<project>/hub/` for new projects. This is the
"now" half: FliHub **reads** both layouts, and nothing creates `hub/` yet (rebuild step 4).
`shared/paths.ts` detects the layout per project folder (`detectProjectLayout`, stray-`hub/` safe)
and `getProjectPaths` returns the right folders. About 20 server sites and 2 client sites that
joined `'recordings'` / `'recording-transcripts'` by hand now go through it. Transcriptions no longer
derive the project from `indexOf('recordings')` (on a hub project that gave `<project>/hub`); they
use `projectDirFromRecordingPath`. T7 hold carries `hub/recordings` only (`HEAVY_SUBFOLDERS`), and
`hub/transcripts` stays local; the storage tree splits `hub/`. Relay keeps `recordings` on the relay
side and maps only the local side. Deleted the stale `shared/paths.js` and `.d.ts`, which vitest was
loading instead of the source. Existing project data untouched. **Same day:** `@flivideo/core` pinned to
v0.2.2. `LAYOUT_DIRS`, `HUB_FOLDER` and `ProjectLayout` come from fli-core. The sync
`detectProjectLayout` stays local because fli-core's `projectLayout` is async, and a parity test
checks the two against each other. **Then v0.2.3:** fli-core added `projectLayoutSync`, so FliHub
deleted its copy and `getProjectPaths` delegates to it. Tests: `shared/projectLayout.test.ts`, `server/src/test/hubLayout.test.ts`,
and the hub block in `storageRoutes.test.ts`.

## Aspect mismatch warning at ingest (2026-09-23)

David: "a big warning … on anything that doesn't match the way the project was set up". When a take
lands, a background probe compares it with the active project's `fli.studio.json` `aspect` (read
through fli-core). It checks the frame size (ffprobe, rotation-aware) AND the real picture inside
any black bars (ffmpeg cropdetect at three points). A mismatch raises a 30-second toast on every tab
and a red `role=alert` banner in Incoming. The take's card also carries the message, for example
"expected 9:16 portrait · got 1920×1080 with a 608×1080 picture (68% black) — set Ecamm to a
1080×1920 canvas". On promotion the warning is saved on the recording in `.flihub-state.json`, and
the row shows it until it is dismissed (`POST /api/recordings/aspect-dismiss`, which keeps
`dismissedAt`). A project with no aspect set is skipped and says so; the 16:9 default is never
assumed. Nothing is blocked or moved. Tests: `aspectCheck.test.ts` (includes a real-ffmpeg synthetic
pillarboxed take) and `AspectWarning.test.tsx`.

## Trash is always visible and emptiable (2026-09-23)

David's rule: a project's `-trash/` is allowed only if it is ALWAYS visible (count + size) and can
be emptied any time. A header pill next to T7 (`TrashIndicator`) shows the active project's trash
on every tab, including "Trash 0" and "Trash ?" when it can't be read. Click it, confirm, and it
empties through the existing `DELETE /api/projects/:code/trash` (safeDelete). A new
`GET /api/projects/:code/trash` reads `-trash/` on every call. It counts exactly what the delete
removes (top-level files) and reports any files in subfolders separately (`nestedCount`); no
current writer creates subfolders. The pill refreshes after every trash action, on window focus
and every 15s. `@flivideo/core` is pinned to v0.6.0 (`TRASH_FOLDER`). `recording-shadows/` is
untouched. Tests: `trashVisibility.test.ts`, `TrashIndicator.test.tsx`.

## Step 4 — New Project starts in the hub layout (2026-09-23)

`POST /api/projects` now creates only the project folder, with no `recordings/`. Under fli-core
v0.5.0 (option A) a folder with no recordings is the hub layout. `POST /api/rename` already runs
`ensureDir`, so the first promoted take lands in `hub/recordings/`, and its transcript goes to
`hub/transcripts/`. chokidar 3.6 was probed: it picks up `hub/recordings/` when that folder is
created after the watcher started. Existing projects are untouched and stay legacy. Test:
`server/src/test/newProjectHub.test.ts`.

## W3 — Open contract: launch args + `POST /api/context`; chapter previews deprecated (2026-09-15)

FliHub meets the FliVideo open contract (`flistudio/docs/open-contract.md` §3). Door 2:
`./start.sh` / `scripts/app.sh start` take `--brand --project [--video]` (→ `FLIVIDEO_*` env,
stamped with `FLIVIDEO_LAUNCH_ID` so restarts don't re-apply). Door 3: `POST /api/context`
(200 / 400 / 404 / 409 / 503) and `GET /api/context` `{ context, missing, refused? }`, derived from
the live config. Both run one `applyContext` resolving through `@flivideo/core` v0.1.0; a folder with
no `fli.studio.json` is accepted as `membership: 'folder'`. A refusal never falls back and shows as
an amber strip. Chapter previews (FR-58) deprecated per roadmap §1.2e: `/api/chapters/generate`,
`/api/manage/regen-chapters`, `/api/manage/regen-all` → 410; the UI affordances and FFmpeg
generation code are gone; legacy `recordings/-chapters/` still lists and plays.
Contract tests: `server/src/test/openContract.test.ts`. → README "Open at a brand and project".

**Deferred — transcripts folder (roadmap §1.2d, brief §2D "only if cheap"): skipped.** New transcripts still go to
`recording-transcripts/`; `transcripts/` is not read. Not cheap because the path has one source,
`shared/paths.ts:48`, but `.transcripts` is used on 36 non-test lines in `server/src`, and six sites hard-code the
literal: `server/src/routes/projects.ts:254`, `server/src/routes/transcriptions.ts:56` (also a write path, with writes
at `:121`/`:204`), `server/src/utils/projectStats.ts:113`, `server/src/utils/poemWuiUtils.ts:83`,
`server/src/utils/scanning.ts:105`, `server/src/scripts/scanProjects.ts:477`; plus the NFR-85 watcher
(`server/src/WatcherManager.ts:192`) and transcript moves on rename (`server/src/utils/renameRecording.ts`). Making
every read site accept both names would touch all of them. No files were moved.

---

## FR-161 — B-roll lane (2026-09-04)

`b-roll/` as a top-level sibling of `recordings/` — chapter-less source media outside the
recording flow. Incoming cards gain a purple **B-roll** button (name only, no chapter);
promote reuses POST /api/rename with `destination: 'b-roll'` — same move + undo tracking,
transcription and shadow deliberately do NOT fire. New B-Roll tab lists/plays/deletes
(delete → `-trash/`). `b-roll` added to HEAVY_SUBFOLDERS so it travels on hold/offload as
well as archive. Verified end-to-end with a generated clip: stats, chapters, stage,
pending-count, queue and shadows all measured identical before/after.
→ `docs/prd/fr-161-b-roll-lane.md`

---

## FR-163 — Auto-filled project codes (2026-09-03)

New Project form pre-fills the next code (highest-ever + 1 per root, persisted high-water
mark in config — gaps never refilled, deletes never reissue). Two fields: read-only code
with pencil-unlock/reset, free-text description converted live (accents, &→and, dots kept,
never truncated) with exact-folder preview and warn-not-block 50-char counter. Collision,
below-next, invalid-code and unreadable/exhausted-root states all surfaced inline.
GET /api/projects/next-code; mark raised on create. 13 server + 7 client unit tests.
Spec: `docs/prd/fr-163-auto-filled-project-codes.md` (§7 open: a00 vs a01; 50 threshold).

---

## FR-162 — Brand switcher dropdown (2026-09-03)

Header gains `FliHub › [brand ▾]`. Brands come from ~/.config/appydave/brands.json merged
with unregistered on-disk v-* roots; switching repoints the whole app (root + activeProject
cleared + T7 published/holding paths derived with it) live, no restart, full UI refresh.
kybernesis added to brands.json. → `docs/prd/fr-162-brand-switcher.md`

---

## FR-157 — Project and chapter YouTube titles (2026-08-30)

`title` at project level and per-chapter, both persisted in `.flihub-state.json`.
`PUT /api/projects/:code/title`, `PUT /api/projects/:code/chapters/:n/title`; surfaced on the
query API (`title` field, `Title:` line in text format, chapter `displayName`). d01-kybernesis
seeded with its five titles + playlist name. Same day: the Recordings view (panel + chapter
headers) and the POEM `chapter-data` payload now read the same titles via one server helper, so
the UI no longer shows the title-cased filename slug when a title exists. Third pass: name and
title both shown — name primary, YouTube title as an editable muted second line (chapter headers,
CHAPTERS panel) plus an editable project title beside "Project Recordings".
→ `docs/prd/fr-157-project-and-chapter-titles.md`

---

## MicCheck Phase 1 — live microphone monitoring (2026-08-26)

New `Mic Check` tab. Answers one question: **am I loud enough?**

Two takes measured -40.2 and -39.0 LUFS — ~20 dB too quiet, using ~7 of the QuadCast's
16 bits. The cause was reading a PEAK meter: with a peak-to-loudness ratio of 20-29 LU
(healthy spoken word is 11-15), one transient parks the peak ~28 dB above the body of
the speech, so peaks look healthy while loudness is far too low. So MicCheck sets gain by
**short-term loudness (3 s, ungated)** and treats true peak as a **guard, never a target**.

Capture targets (NOT delivery targets — audio-clean applies make-up gain downstream):
short-term -26..-20 LUFS green; true peak <= -6 dBTP guard.

**New:**
- `client/public/miccheck-worklet.js` — BS.1770 K-weighting -> short-term LUFS + sample
  peak + clip counts. In `public/` so Vite ships it untransformed; loaded via
  `audioWorklet.addModule('/miccheck-worklet.js')`.
- `client/src/hooks/useMicAnalyser.ts` — device acquisition. Pins the QuadCast by
  deviceId and **refuses virtual devices**: the macOS default input is `krisp microphone`,
  which denoises before anything downstream sees the audio, so a plain `{audio:true}`
  would have produced a spectacular fake noise-rejection result.
- `client/src/utils/micGrading.ts` — the colour model, kept separate and unit-tested
  because a wrong number is visible but a wrong *colour* is trusted.
- `client/src/components/MicCheckPage.tsx` — three metric cards, four-way constraint
  display (asked/got/capable/supported), and the system-processing probe.

**Changed:** `client/src/App.tsx` — five mechanical edits mirroring the `mockups` tab.
No server work in Phase 1.

**Acceptance gate:**
- EBU Tech 3341 calibration: 1 kHz sine at -18 dBFS reads **-17.993 LUFS** (target
  -18.0 +/- 0.1) — in Node AND in Chrome's real AudioWorklet scope via OfflineAudioContext,
  against the file Vite serves.
- ffmpeg `ebur128` cross-check on the same file: **0.007 LUFS** apart on sine,
  **0.039** on pink noise.
- 17 worklet tests + 25 grading tests. The worklet tests import the shipped file and
  shim the AudioWorklet globals — they do not reimplement the DSP.

**Colour model:** GREY means "not yet measurable" and always states why; it never falls
back to green. Room tone at -61.5 LUFS reads grey ("no speech detected"), NOT red —
grading it red would tell David to turn the gain up until his fans hit -23 LUFS.

**Phase 1 limits, stated in the UI:** sample peak, not true peak (no 4x oversampling yet,
so it reads up to ~3 dB optimistic); no SNR, spectrum, proximity or pattern detection.

---

## FR-156 — Delete Recording (2026-08-26)

Once a take was renamed into the project there was no way to remove it from the app —
Rename / Move to Chapter / +Tag / Split / Safe / Park and nothing else. Finder was the
only escape.

The catch: renaming fans one take out into up to five files across three folders
(.mov + shadow + .json/.srt/.txt transcripts). The pre-existing `POST /api/trash`
(FR-5) moves only the path given, so wiring it straight in would have left four
orphans.

**New:**
- `server/src/utils/recordingArtifacts.ts` — `findRecordingArtifacts()` discovers
  every file belonging to a recording; `moveArtifactToTrash()` suffixes on collision
  so an earlier trashed take is never overwritten.
- `POST /api/recordings/trash` with a `dryRun` flag.
- Delete button on the recording row + a confirmation dialog naming every file,
  its role and the total size.

**Design note:** the warning and the action share one server-side discovery path
(`dryRun: true` vs not). A client-side guess at "what will be deleted" would drift
from what actually moves, and that failure is silent — you'd be warned about three
files while five moved.

**Changed:**
- `ConfirmationModal` gained `filesLabel` and `maxFilesShown` (default 3 preserved).

**Verified against the running server:** dryRun reported 5 and touched nothing; real
run moved all 5 and left the source folders empty; a same-name second take suffixed
to `-1.mov` with the earlier copy byte-identical; nonexistent file returned a clean
error. Full UI round-trip confirmed — toast read "Moved 5 files to -trash" and disk
matched. 11 new unit tests.

**Not built:** batch delete from the multi-select toolbar (endpoint already takes an
array), undo/restore from `-trash`, and "send back to Incoming".

---

## FR-154 — Orientation-Aware Video Playback (2026-08-26)

Ecamm vertical recordings played back letterboxed into a landscape frame. Every video
stage in the client hardcoded `aspectRatio: '16/9'`, so a true 1080x1920 source was
pillarboxed into a 896x504 box — measured 596px of dead black, video reduced to a strip.

The file itself was never the problem: `ffprobe` confirms 1080x1920, h264, no rotation
tag and no side-data rotation. Purely a client layout assumption.

**New:**
- `client/src/hooks/useVideoAspect.ts` — reads `videoWidth / videoHeight` on
  `loadedmetadata`, exposes `{ aspect, isPortrait, readAspect, reset }`. Defaults to
  16:9 until metadata arrives so the common landscape case never flickers.

**Changed:**
- `client/src/components/shared/VideoPlayerModal.tsx` — stage uses the measured aspect
  with `maxHeight: 70vh`; modal narrows to `max-w-md` / `max-w-lg` for portrait sources;
  aspect resets on `videoUrl` change so prev/next re-measures. Covers Incoming,
  Recordings and Relay previews.
- `client/src/components/WatchPage.tsx` — same treatment; added `PORTRAIT_SIZE_CLASSES`
  alongside the existing `SIZE_CLASSES`.

**Verified in the running app** (measured via DOM, not eyeballed):

| Source | Stage before | Stage after | Sheet |
| ------ | ------------ | ----------- | ----- |
| 1080x1920 portrait | 896x504, 596px pillarbox | 448x741, zero pillarbox | `max-w-md` |
| 1920x1080 landscape | 896x504 | 896x504 (unchanged) | `max-w-4xl` |

Suite: 1237 passed, 2 skipped, 46 files. Typecheck clean.

**Not covered:** rotation-metadata files (`rotate=90`) — Ecamm does not produce them.

---

## FR-155 — Ecamm Dual-Mode Ingestion (2026-08-26, documented only)

Captured, not built. Ecamm dual mode writes a folder-per-take containing both a
landscape and a vertical `.mov`; `server/src/watcher.ts:15` globs `~/ecamm/*.mov`
flat, so dual-mode takes are invisible — `/api/files` returned `[]` with both files
on disk. Recursing the glob is trivial; deciding what the vertical file *is* (variant,
shadow, or discard) is the open question. See `docs/prd/fr-155-ecamm-dual-mode-ingestion.md`.

**Interim guidance:** leave dual mode off.

---

## B065 — Archive Offload + Disk Observability Polish (2026-04-08)

Post-B064 polish pass. No new campaign — fixes and UX improvements from first real use.

**Bug fixes:**
- `useHoldStatus` was returning the raw `{ success, data }` wrapper — `ssdMounted` was always `undefined`, causing "SSD not connected" even with T7 plugged in. Fixed with `.then(res => res.data)` unwrap.
- Code validation regex rejected project codes containing dots (e.g. `b75-...-4.5`) with 400. Fixed to only reject path separators and `..`.

**New:**
- `SsdIndicator` component in app header — green dot when T7 mounted, faint when not. Clicks navigate to Projects tab.
- Global `GET /api/projects/ssd-status` endpoint (no project code required).

**UX changes:**
- "SSD Hold" → "SSD Offload", "Hold on SSD" → "Offload to SSD" throughout drawer + modal
- "Dry Run" → "Preview" — now shows bytes to be copied and destination path
- Project count (76 of 76) moved inline into filter bar — no separate row
- Disk column totals: moved from misaligned toolbar row to `thead` second row + `tfoot` row, both column-aligned

**Not yet tested:** End-to-end offload/delete flow (David returning to this in a future session).

---

## Per-Item History

### FR-147: Relay Project Awareness — Two-Pool Split

| Date       | Change                                      | Commit |
| ---------- | ------------------------------------------- | ------ |
| 2026-03-25 | Implemented two-pool relay split            | -      |

**What was implemented:**
- Server: Enhanced browse returns `projectExists: boolean` per relay project when `detailed=true`
- Server: Collect endpoint rejects requests for non-existent projects instead of silently auto-creating dirs
- Client: Blocked projects banner in RelayTool with file counts and one-click "Sync Video Project" button
- Client: ProjectsPanel relay indicator shows amber warning badge for projects not synced locally
- Client: After video-project pull, relay queries auto-invalidate so blocked items move to Ready pool
- Works bidirectionally (Creator receiving and Editor receiving)

### UX Improvements Batch (I-2, R-1, R-2, R-4, R-5, P-3, C-1, C-2, C-3, C-4)

| Date       | Change                                      | Commit |
| ---------- | ------------------------------------------- | ------ |
| 2026-03-16 | UX polish pass — 3 changes, 7 already in place | -   |

**What was implemented:**
- I-2: Preview filename in NamingControls.tsx bumped from `text-base` → `text-lg`
- R-2: Safe row styling changed from green highlight to muted gray (`bg-gray-50 border-gray-200`, text `text-gray-400`)
- R-5: Toggle labels in RecordingsView.tsx made subtler (`text-gray-400`, lowercase, tighter gap)

**Already in place (no changes needed):**
- R-1: Chapter headings already show "01 Poem Planning" — no brackets
- R-4: `formatTimestamp` already shows HH:MM for today, date for older files
- P-3: "+ Add new project..." already sits at bottom of table
- C-1: `collapsePath` already applied to all paths on load
- C-2/C-3/C-4: `hasChanges`, "Unsaved changes" text, disabled Save — all in place

**Files changed:**
- `client/src/components/NamingControls.tsx` (I-2 — text-lg preview filename)
- `client/src/components/RecordingsView.tsx` (R-2 safe row styling, R-5 toggle labels)

**Status:** ✓ Complete

---

### FR-145: Escape Key Closes Video Preview Modal

| Date       | Change                              | Commit |
| ---------- | ----------------------------------- | ------ |
| 2026-03-16 | Verified already implemented        | -      |

**Already in place:**
- `RecordingVideoModal.tsx:68-76` — useEffect keydown listener calling `onClose()` on Escape
- `IncomingVideoModal.tsx:63-71` — same pattern
- Watch screen uses inline player (no modal)

**Status:** ✓ Complete (pre-existing)

---

### FR-139: Folders Tool — Remove Undefined Button

| Date       | Change                              | Commit |
| ---------- | ----------------------------------- | ------ |
| 2026-03-16 | Verified already removed            | -      |

**Already in place:**
- No Folders button in `ToolsSidebar.tsx`
- `activeTool` type in `ManagePanel.tsx` already excludes `'folders'` (comment: FR-139 removed)

**Status:** ✓ Complete (pre-existing)

---

### FR-143: SRT Clipboard Copy Button

| Date       | Change                                                              | Commit |
| ---------- | ------------------------------------------------------------------- | ------ |
| 2026-02-25 | Implemented clipboard copy for SRT files in S3 Staging PREP section | -      |

**What was implemented:**
- New `GET /api/s3-staging/srt-text?path=<filepath>` endpoint — reads SRT file, strips sequence numbers and timestamp lines, returns clean plain text
- `listFiles()` in `/status` endpoint now includes absolute `path` per file
- `FileInfo` interface in `useS3StagingApi.ts` gains optional `path` field
- `FileList` component gains `showSrtClipboard` prop — renders inline 📋 button on `.srt` files only
- PREP Source and PREP Staging columns pass `showSrtClipboard={true}`; POST section unchanged
- Clicking button copies stripped transcript text via `navigator.clipboard.writeText()`
- Success toast "Copied to clipboard" / error toast "Copy failed"
- Bug fix: timestamp regex changed from `\d{3}` to `\d{1,3}` to handle Whisper SRTs with inconsistent millisecond digits (e.g. `,00` vs `,630`)

**Files changed:**
- `server/src/routes/s3-staging.ts` (modified — listFiles path + new srt-text route + regex fix)
- `client/src/hooks/useS3StagingApi.ts` (modified — FileInfo.path field)
- `client/src/components/shared/S3StagingTool.tsx` (modified — FileList + API_URL import)

**Status:** ✓ Complete

---

### FR-141: Export & S3 Workflow Overhaul

| Date       | Change                                                    | Commit  |
| ---------- | --------------------------------------------------------- | ------- |
| 2026-02-16 | Consolidated Export + S3 into unified Manage tool         | 99b281f |
| 2026-02-16 | Cleanup: deleted S3StagingPage, ExportPanel, export routes | -       |

**What was implemented:**
- New "Export/S3" tool in Manage sidebar with 4-section drawer
- Copy Folder Path, Open in Finder buttons
- Gling Info (filename + dictionaries)
- Edit Folders (status + Create/Open)
- S3 PREP section (upload status + button)
- S3 POST section (file list + download)
- S3 CLEANUP section (Clean Local + Clean S3)
- Old files deleted: S3StagingPage.tsx, ExportPanel.tsx, export.ts
- Export tab removed, S3 Staging modal removed from settings

**Status:** ✓ Complete

---

### FR-140: Chapter Move & Cascade Renumbering

| Date       | Change                                          | Commit |
| ---------- | ----------------------------------------------- | ------ |
| 2026-01-06 | Specification completed - Ready for development | -      |
| 2026-02-16 | Implementation complete                         | -      |

**What was specified:**

**PO Decision:** Move with automatic cascade (NOT gap compression)

**Core Features:**

1. **Move Chapter Down** - Fill gap (03→02 causes 05→04)
2. **Move Chapter Up** - Create gap (03→05 causes 04→03)
3. **Automatic Cascade** - Chapters between source/target shift automatically
4. **Preview Panel** - Shows all affected chapters before execution
5. **Descending Processing** - High to low prevents conflicts

**Key Insight from User:**

> "It's not 01,03,05 → 01,02,03. What it is, is that 03 can move up to 02, and everything below it should increase by one."

**Technical:**

- Reuses FR-130 delete+regenerate pattern
- Reuses FR-137 SlideOutDrawer pattern
- New cascade calculation algorithm
- 2 new endpoints: preview + execute
- Estimated: 4-6 hours, ~300-400 LOC

**User Impact:**

- Eliminates manual cascade calculation
- One-click chapter reorganization
- Addresses pain point from FR-138 testing
- Preview prevents mistakes

**Status:** Ready for developer handover (HIGH priority)

---

### FR-139: Folders Tool Specification

| Date       | Change                                | Commit |
| ---------- | ------------------------------------- | ------ |
| 2026-01-06 | PO Decision - Remove undefined button | -      |

**What was decided:**

**PO Decision:** Remove the "Folders" button (Path A)

**Rationale:**

1. User couldn't remember what it was for
2. User confused it with Export tool's folder management
3. No clear use case after 6 months
4. Better to remove than show "coming soon" indefinitely
5. Focus development on defined features (FR-140)

**Quote from user:**

> "I don't really understand your questions related to folders tool. I don't even remember what it was about."

**Implementation:**

- Remove button from ToolsSidebar.tsx
- Remove drawer from ManagePanel.tsx
- Update `activeTool` type
- Estimated: 30 minutes

**Alternative paths rejected:**

- Path B: Repurpose for FR-135 (FR-135 is LOW priority)
- Path C: Define new feature (no clear use case)

**Status:** Ready for developer (quick cleanup task)

---

### FR-136/137/138/139: Tool-Oriented Manage Panel & Sub-Requirements

| Date       | Change                                 | Commit |
| ---------- | -------------------------------------- | ------ |
| 2026-01-06 | Documentation & Requirements Breakdown | -      |

**What was implemented (2026-01-04 to 2026-01-06):**

**FR-136: Tool-Oriented Manage Panel (Core Architecture) - ✓ Complete**

Implemented tool-oriented UI with vertical sidebar and slide-out drawers, superseding FR-131 Phase 2 approach.

**Core Architecture:**

- ToolsSidebar component (147 lines) - Vertical tool palette
- SlideOutDrawer component (51 lines) - Reusable drawer with animations
- Tool-oriented state management (activeTool, mutual exclusivity)
- ESC/overlay close behaviors
- Tool registration pattern

**Simple Tools (4/4 Complete):**

1. Regen Shadows - Immediate execution
2. Regen Transcripts - Queue with count
3. Regen Chapters - Confirmation modal with editable settings
4. Regen All - Sequential with progress tracking

**Export Tool (Complete):**

- ExportPanel component (593 lines)
- Gling prep UI (filename, dictionaries, folders)
- FR-126 Manifest integration (Clean/Restore)
- Edit folder creation/management
- Auto-save pattern for dictionaries

**Commits:**

- `3809e30` - Export Tool drawer with Gling prep functionality (2026-01-06)
- `5ba69b1` - ToolsSidebar backend connection + regen tools (2026-01-04)

**Files Created (6):**

- `client/src/components/shared/ToolsSidebar.tsx` (147 lines)
- `client/src/components/shared/SlideOutDrawer.tsx` (51 lines)
- `client/src/components/shared/ExportPanel.tsx` (593 lines)
- `client/src/components/shared/RegenToolbar.tsx` (386 lines)
- `client/src/components/shared/ConfirmationModal.tsx` (180 lines)
- `client/src/components/shared/SelectionBadge.tsx` (30 lines)

**Files Modified (4):**

- `client/src/components/ManagePanel.tsx` - Tool integration
- `server/src/routes/manage.ts` - Regen endpoints (+690 lines)
- `shared/types.ts` - Socket.io event types
- `server/src/index.ts` - Route wiring

**FR-137: SlideOutDrawer Tool Pattern - ✓ Implemented (Documented Retroactively)**

Created comprehensive documentation for the architectural pattern that was implemented as part of FR-136.

**Documented:**

- When to use slide-out vs modal vs inline
- Standard drawer behaviors (ESC, overlay, mutual exclusivity)
- Component APIs (SlideOutDrawer, ToolsSidebar)
- State management patterns
- Animation specifications (300ms slide, 200ms fade)
- Width guidelines (380px default, 480px medium, 560px wide)
- Code examples for adding new tools

**File Created:**

- `docs/prd/fr-137-slideout-drawer-pattern.md` (full pattern documentation)

**FR-138: Rename Tool Specification - ⚠️ Partial (Needs Chapter/Sequence/Tags/Preview)**

Created detailed specification for complete Rename tool implementation.

**Current State (Basic):**

- Single text input for label
- Apply/Close buttons
- Warning about transcript regeneration
- Uses existing backend endpoint

**Missing (Specified in FR-138):**

- Chapter dropdown (01-99 with auto-detection)
- Sequence numbering (preserve/renumber options)
- Tags checkboxes (from config.availableTags + custom)
- Preview section (shows before → after)
- Pre-fill logic from selected files
- Validation UI (real-time kebab-case validation)

**File Created:**

- `docs/prd/fr-138-rename-tool-specification.md` (complete field-by-field spec)

**Estimated Effort:** 5-8 hours to complete

**FR-139: Folders Tool Specification - ❌ Blocked (Needs Feature Definition)**

Created placeholder PRD identifying that "Folders" tool has no specification.

**Current State:**

- Button exists in ToolsSidebar
- Placeholder drawer: "Folder management functionality coming soon..."
- No defined purpose

**Options Identified:**

1. Edit Folder Management (duplicate of Export tool)
2. Recording Organization (requires architectural changes)
3. Chapter Tools / FR-135 (rename button)
4. Project Structure Validation (new utility)
5. Remove button until feature defined

**File Created:**

- `docs/prd/fr-139-folders-tool-specification.md` (identifies gap, proposes options)

**Requires:** Stakeholder decision on what "Folders" should do

**Requirements Breakdown Created (2026-01-06):**

Split FR-136 into four trackable requirements:

- FR-136: Core Architecture (✓ Complete)
- FR-137: SlideOutDrawer Pattern (✓ Documented)
- FR-138: Rename Tool Full Spec (Partial)
- FR-139: Folders Tool Definition (Blocked)

**PO Lessons Learned:**

1. "Press button, drawer opens" is NOT a specification
2. Must document architectural patterns (not just implement)
3. Split complex requirements into sub-requirements upfront
4. Track partial completion properly
5. Field-by-field specs required for forms (not just "rename panel")

**User Impact:**

- Tool-oriented workflow eliminates forced-rename UX
- Consistent pattern for all tools (extensible)
- Export tool fully functional with all Gling prep features
- Rename tool functional but basic (enhancement optional)
- Folders tool undefined (decision needed)

---

### FR-131 Phase 2: Manage Panel Regeneration Toolbar & Chapter-Level Rename

| Date       | Change      | Commit |
| ---------- | ----------- | ------ |
| 2026-01-04 | Implemented | -      |

**What was built:**
Completed FR-131 Phase 2 with three major features: Regeneration Toolbar (4 buttons), Chapter-Level Rename dropdown, and Shared Code Documentation.

**Feature 1: Regeneration Toolbar**

Added collapsible toolbar with 4 buttons to regenerate derivative files:

1. **Regen Shadows** (FAST - ~1ms per file)
   - Deletes existing shadow files in `recording-shadows/`
   - Regenerates 240p preview videos from source recordings
   - Socket.io event: `regen:shadows:complete`

2. **Regen Transcripts** (SLOW - 5-10 min per file, queued)
   - Queues transcription jobs for recordings without transcripts
   - Optional `force` parameter to re-transcribe ALL files
   - Uses existing transcription queue system

3. **Regen Chapters** (EXPENSIVE - 30-60s per chapter)
   - Deletes existing chapter videos in `recordings/-chapters/`
   - Regenerates chapter videos from recordings
   - Real-time progress via Socket.io: `regen:chapters:progress`

4. **Regen All** (SEQUENTIAL)
   - Runs shadows → transcripts → chapters sequentially
   - Progress updates for each step via Socket.io
   - Best-effort error handling (continues on error, reports at end)

**Backend Implementation:**

**New Routes:**

- `POST /api/manage/regen-shadows` - Regenerate shadow files
- `POST /api/manage/regen-transcripts` - Queue transcriptions
- `POST /api/manage/regen-chapters` - Regenerate chapter videos (async)
- `POST /api/manage/regen-all` - Regenerate all (async, sequential)

**Helper Functions:**

- `regenerateShadowsInternal()` - Shadow regeneration logic
- `regenerateTranscriptsInternal()` - Transcript queuing logic
- `regenerateChaptersInternal()` - Chapter regeneration logic
- `regenerateAllAsync()` - Sequential orchestrator
- `regenerateChaptersAsync()` - Async chapter generation with progress

**Socket.io Events (added to `shared/types.ts`):**

- `regen:shadows:complete` - Shadow regeneration complete
- `regen:chapters:progress` - Chapter-by-chapter progress
- `regen:chapters:complete` - All chapters complete
- `regen:all:started` - All regeneration started
- `regen:all:progress` - Step-by-step progress (shadows/transcripts/chapters)
- `regen:all:complete` - All regeneration complete
- `regen:all:error` - Regeneration error

**Frontend Implementation:**

**New Component:**

- `client/src/components/shared/RegenToolbar.tsx` (280 lines)
  - Collapsible toolbar (localStorage persists state)
  - Confirmation dialogs for expensive operations
  - Real-time progress display via Socket.io
  - Progress bar with percentage and current item display

**Feature 2: Chapter-Level Rename**

Added dropdown to rename all files in a chapter at once:

- Select chapter from dropdown (shows file count)
- Input new label (pre-fills current chapter label)
- "Rename Ch XX" button
- Reuses existing `POST /api/manage/bulk-rename` endpoint
- Same FR-130 delete+regenerate logic
- Confirmation dialog with file count

**UI Location:**

- Inside bulk rename section in ManagePanel
- Separated by border with "Or rename by chapter:" header
- Appears only when files are selected (same condition as bulk rename)

**Feature 3: Shared Code Documentation**

Created comprehensive documentation for shared code between RecordingsView and ManagePanel:

**New File:**

- `docs/architecture/shared-code-index.md` (300+ lines)

**Contents:**

- Decision rules (when to share code vs keep separate)
- Client-side shared hooks (useRecordings, useConfig, useRecordingsSocket)
- Client-side shared components (LoadingSpinner, ErrorMessage, RegenToolbar)
- Client-side shared utilities (formatFileSize, formatChapterTitle, extractTagsFromName)
- Server-side shared routes (bulk-rename, regen endpoints)
- Server-side shared utilities (renameRecording, createShadowFile, queueTranscription, etc.)
- Code examples and JSDoc patterns
- Future refactoring opportunities

**Files Created (3):**

- `client/src/components/shared/RegenToolbar.tsx` (280 lines)
- `docs/architecture/shared-code-index.md` (300+ lines)

**Files Modified (4):**

- `server/src/routes/manage.ts` (+480 lines) - 4 regen endpoints + helper functions
- `server/src/index.ts` (1 line) - Pass `io` to createManageRoutes
- `client/src/components/ManagePanel.tsx` (+80 lines) - RegenToolbar + chapter rename
- `shared/types.ts` (+7 lines) - Socket.io event types

**Total LOC:** ~850 lines

**UX Enhancements:**

- Collapsible toolbar (saves screen space)
- Real-time progress updates (no page refresh needed)
- Confirmation dialogs prevent accidental operations
- Best-effort error handling (show errors but continue)
- Toast notifications for completion
- Disabled state during operations (prevents double-clicks)

**Testing:**

- Backend endpoints compile successfully
- Socket.io event types validated
- Frontend component integrates into ManagePanel
- Chapter rename reuses existing bulk rename logic (already tested)

**User Impact:**

- Quick regeneration of derivative files without manual deletion
- Faster workflow for chapter-level renaming
- Clear documentation for future developers
- Real-time feedback during long operations

**Ready to Test:**

- Start dev server (`npm run dev`)
- Navigate to Manage panel
- Test regen buttons with a real project
- Test chapter rename dropdown
- Verify Socket.io progress updates in console

---

### FR-130: Simplify Rename Logic (Delete+Regenerate)

| Date       | Change      | Commit |
| ---------- | ----------- | ------ |
| 2026-01-03 | Implemented | -      |

**What was built:**
Simplified rename logic using delete+regenerate pattern instead of complex multi-directory renaming. Three critical bugs discovered and fixed during implementation.

**Three-Phase Algorithm:**

1. **Delete derivable files** - Shadows, transcripts (all 5 formats), chapter videos
2. **Rename core files** - Recording file, state key migration, manifest updates
3. **Regenerate derivables** - Shadow files (instant), transcriptions (queued)

**Core Features:**

- **State migration** - Preserves parked, annotation, safe flags when renaming
- **Manifest updates** - Updates FR-126 manifest filename references
- **Queue check** - Prevents rename during active transcription
- **User feedback** - Warning banner + enhanced toast notifications

**CRITICAL BUGS FOUND & FIXED:**

**Bug 1: Shadow Files Wrong Extension**

- **Problem:** Code tried to delete `.txt` shadow files, but shadows are `.mp4` files
- **Impact:** Old shadow files were never deleted, causing duplicate entries in UI
- **Fix:** Changed deletion target from `.txt` to `.mp4`
- **Evidence:** `[FR-130] Deleted: 04-1-steve-showcase-test.mp4`

**Bug 2: Incomplete Transcript Deletion**

- **Problem:** Whisper creates 5 file types (`.txt`, `.srt`, `.json`, `.vtt`, `.tsv`), but only 2 were deleted
- **Impact:** Orphaned `.json`, `.vtt`, `.tsv` files remained after rename
- **Fix:** Now deletes all 5 transcript file types
- **Evidence:** `[FR-130] Deleted: 04-1-steve-showcase-test.txt/srt`

**Bug 3: FR-111 Architecture Mismatch**

- **Problem:** Code assumed physical `-safe` folders (old architecture), but FR-111 Phase 3 migrated to state-based flags
- **Impact:** Code tried to access non-existent `-safe` subfolders
- **Fix:** Updated to FR-111 Phase 3 - all files stay in main folders, safe is just metadata

**Bug 4: Socket.IO Events Missing (CRITICAL)**

- **Problem:** Park/unpark/safe/restore endpoints wrote state files but didn't emit Socket.IO events
- **Impact:** Developer Tools (FR-127) showed stale data, users had to refresh page to see state changes
- **Fix:** Added `io.emit('recordings:changed')` to all four endpoints + created `useDeveloperSocket()` hook
- **Affected endpoints:** `/recordings/park`, `/recordings/unpark`, `/recordings/safe`, `/recordings/restore`
- **Result:** Real-time state updates now work - Developer Tools auto-refreshes on park/unpark/safe operations

**Code Improvements:**

- Rename endpoint: 152 → 139 lines (9% reduction in route code)
- New utility: 240 lines of clean, testable functions
- No special case handling (delete+regenerate is uniform)
- Reuses existing systems (shadows, transcription queue, state management)

**Files created:**

- `server/src/utils/renameRecording.ts` (240 lines) - New utility with 6 exported functions

**Files modified:**

- `server/src/routes/transcriptions.ts` - Added `getActiveJob()` and `getQueue()` getters
- `server/src/index.ts` - Queue getter integration + pass `io` to routes
- `server/src/routes/index.ts` - Replaced rename-chapter endpoint (152 → 139 lines) + Socket.IO events for park/unpark/safe/restore
- `client/src/components/RenameLabelModal.tsx` - Warning banner + toast notifications
- `client/src/hooks/useSocket.ts` - Added `useDeveloperSocket()` hook for real-time state updates
- `client/src/App.tsx` - Added `useDeveloperSocket()` at app level (always active)

**UX Changes:**

- Yellow warning banner: "⚠️ Transcripts will be regenerated (5-10 minutes)"
- Enhanced toast notifications:
  - Single file: "Renamed to {filename}" + "Transcription queued (view progress in Transcriptions tab)"
  - Multiple files: "Renamed {count} files" + "Transcriptions queued..."
  - Duration: 5 seconds (from 3 seconds)

**Testing Results:**
Verified working:

- ✅ Shadow deletion: `.mp4` files correctly deleted
- ✅ Transcript deletion: All 5 file types (`.txt`, `.srt`, `.json`, `.vtt`, `.tsv`) deleted
- ✅ Shadow regeneration: New `.mp4` created with correct name
- ✅ Transcript regeneration: Queued successfully
- ✅ Transcription conflict: Rename blocked during active transcription
- ✅ State preservation: Parked/annotation flags preserved (needs user verification)
- ✅ FR-111 compliance: No physical `-safe` folders used
- ✅ Socket.IO events: Developer Tools auto-refreshes on park/unpark/safe operations
- ✅ Real-time updates: No page refresh required for state changes

**Verification:**
Use FR-127 Developer Tools (⚙️ → 🔍) to inspect `.flihub-state.json`:

- `recordings[newFilename]` - Verify parked/annotation/safe preserved
- `editManifest[folder].files[]` - Verify filename updated

**Next steps for user:**

1. Verify state preservation (park + annotate → rename → confirm preserved)
2. Verify manifest updates (export → rename → check FR-127 Dev Tools)
3. User acceptance testing with real project data
4. Monitor for duplicate shadow files (should not occur)

---

### FR-128: Recording Quick Preview

| Date       | Change      | Commit |
| ---------- | ----------- | ------ |
| 2026-01-03 | Implemented | -      |

**What was built:**
Added a play button (▶) to each recording row on the Recordings page that opens a video preview modal with playback speed controls.

**Core Features:**

- **Play Button**
  - Positioned at left side of each recording row (before filename)
  - Blue ▶ icon with hover state
  - Disabled (grayed with tooltip) for shadow-only files
  - Tooltip: "Video not available locally"

- **RecordingVideoModal Component**
  - Cloned from IncomingVideoModal pattern
  - Video player with 16:9 aspect ratio
  - Autoplay on open
  - HTML5 video controls (play/pause, scrubbing, volume)
  - Range request support for seeking

- **Playback Speed Controls**
  - Presets: 1x, 1.5x, 2x, 2.5x, 3x
  - Default: 2x (or last saved speed)
  - Speed persists to localStorage: `flihub:watch:playbackSpeed`
  - Shared across Incoming, Watch, and Recordings preview

- **Metadata Display**
  - Filename in modal header
  - Duration and file size in controls bar
  - Close button (X) in top-right

- **Keyboard Shortcuts**
  - Escape key closes modal
  - Click overlay (dark background) closes modal

**Files created:**

- `client/src/components/RecordingVideoModal.tsx` (196 lines)

**Files modified:**

- `client/src/components/RecordingsView.tsx` - Added play button, modal state, component render
- `server/src/routes/video.ts` - Added `GET /api/video/recordings/:filename` endpoint

**API Endpoint:**

- `GET /api/video/recordings/:filename` - Serves video from project recordings folder with Range request support

**Implementation time:** ~2 hours (matched estimate)

**User impact:**

- Quick video preview without leaving Recordings page
- Consistent UX with Incoming page preview
- Faster decision-making during recording review
- No navigation required for spot-checks

**Complements:**

- FR-106: Incoming Video Preview (same modal pattern)
- FR-71: Watch Page (alternative deep-review workflow)
- FR-88: Shadow Fallback (disabled state for shadow files)

---

### FR-127: Developer Drawer (Data Files Viewer)

| Date       | Change      | Commit  |
| ---------- | ----------- | ------- |
| 2026-01-03 | Implemented | 7f5462c |

**What was built:**
Professional developer tools drawer with Monaco Editor integration for viewing and debugging internal JSON files without leaving FliHub.

**Core Features:**

- Monaco Editor integration (VSCode's actual editor)
  - Perfect syntax highlighting (VSCode Dark+ theme)
  - Collapsible JSON sections with +/- icons
  - Line numbers and professional code viewing
  - Read-only mode prevents accidental edits

- Resizable drawer
  - 800px default width (resizable 300-1000px)
  - Drag left edge to resize
  - Width persists to localStorage
  - No black overlay - slides over content without blocking app

- Tab navigation
  - Three tabs: `.flihub-state.json` | `config.json` | `telemetry.jsonl`
  - Simple, clean navigation (rejected tree view)
  - File metadata: path, size, modified date, line count

- Actions
  - Copy JSON - Copies formatted JSON to clipboard
  - Open in Editor - Opens file in default text editor (VSCode, TextEdit, etc.)
  - Refresh - Reloads file content from disk
  - Sticky action bar always visible while scrolling

**Access:**

- Cog menu (⚙️) → 🔍 Developer Tools
- Escape key closes drawer

**Use Cases:**

- Debug application state
- Verify FR-126 manifest creation
- Inspect configuration
- Review transcription performance
- Support debugging

**Files created:**

- `client/src/components/DeveloperDrawer.tsx` (307 lines)
- `server/src/routes/developer.ts` (195 lines)

**Files modified:**

- `server/src/index.ts` - Registered developer routes
- `server/src/routes/system.ts` - Added `POST /api/system/open-file-by-path`
- `client/src/App.tsx` - Drawer state, menu item, component render
- `client/src/hooks/useApi.ts` - Added 3 hooks
- `client/src/constants/queryKeys.ts` - Developer query keys

**API Endpoints:**

- `GET /api/developer/project-state` - Returns `.flihub-state.json`
- `GET /api/developer/config` - Returns `config.json`
- `GET /api/developer/telemetry` - Returns `transcription-telemetry.jsonl`
- `POST /api/system/open-file-by-path` - Opens file in default editor

**Dependencies:**

- `@monaco-editor/react` - VSCode editor component

**Design Iterations:**

1. Custom JSON viewer ❌
2. @uiw/react-json-view ❌
3. react-json-view-lite ❌
4. Monaco Editor ✅ (Perfect VSCode experience)

**Time:** ~6-7 hours (within 5-7 hour estimate)

**User impact:**

- Developers can debug state without leaving app
- Exactly matches VSCode's JSON viewing experience
- Essential tool for FR-126 manifest verification
- Professional developer experience

---

### FR-126: Edit Folder Manifest & Cleanup

| Date       | Change      | Commit  |
| ---------- | ----------- | ------- |
| 2026-01-03 | Implemented | 5229de0 |

**What was built:**
Manifest-based copy tracking system with clean/restore operations to save disk space after exporting files to Gling.

**Core Features:**

1. **Manifest Creation** (automatic during copy)
   - Tracks which files were copied to edit folders
   - SHA-256 hash of first 1MB (fast change detection)
   - Timestamp and size metadata
   - Stored in `.flihub-state.json` under `editManifest`

2. **Clean Edit Folder** (new button)
   - Deletes source `.mov/.mp4` files from edit folders
   - Preserves Gling output files (not in manifest)
   - Shows confirmation with size savings
   - Manifest remains intact for restore

3. **Restore for Gling** (new button)
   - Re-copies original files from `recordings/` → edit folder
   - Validates originals exist before copying
   - Warns if originals changed (hash mismatch)
   - Atomic operation (all or nothing)

**Status Indicators:**

- 🟢 Present (X.X GB) - Source files exist in edit folder
- 🔴 Cleaned - Source files deleted, ready to restore
- ⚠️ Changed (N files) - Originals modified since copy
- ❌ Missing (N files) - Originals no longer exist

**Example workflow:**

1. Copy 12 files to Gling → Edit → Clean (saves 2.4 GB)
2. Gling crashes or session closes
3. Restore with 1 click → Continue editing
4. No need to remember which files were selected

**Files created:**

- `server/src/utils/editManifest.ts` (230 lines)
  - `calculateFileHash()` - SHA-256 hash
  - `createManifest()` - Generate manifest
  - `getManifestStatus()` - Check state
  - `cleanEditFolder()` - Delete sources
  - `restoreEditFolder()` - Re-copy from recordings

**Files modified:**

- `shared/types.ts` (+90 lines) - Manifest types
- `server/src/utils/projectState.ts` (+28 lines) - Manifest helpers
- `server/src/routes/export.ts` (+180 lines) - New endpoints
- `client/src/hooks/useEditApi.ts` (+55 lines) - Query hooks
- `client/src/components/ExportPanel.tsx` (+105 lines) - UI

**API Endpoints:**

- `GET /api/export/manifest-status/:folder` - Returns status
- `POST /api/export/clean-edit-folder` - Delete source files
- `POST /api/export/restore-edit-folder` - Restore from manifest
- Enhanced: `POST /api/export/copy-to-gling` - Creates manifest

**Value:**

- Disk space savings: 2-10 GB per project during editing
- Safe: Originals never touched in recordings/
- Manifest provides audit trail
- Can restore anytime
- Gling outputs automatically preserved

**Critical bug fixed during development:**

- Missing .js extension in imports (TypeScript ES modules)
- Wrong fs API usage (callback-based vs. promise-based)
- Missing type annotations
- Server compiles cleanly after fixes

**Verification via FR-127:**
Users can now verify manifest creation by opening Developer Tools and inspecting `.flihub-state.json` → `editManifest` section.

---

### FR-119: API Documentation & Testing Page

| Date       | Change                | Commit  |
| ---------- | --------------------- | ------- |
| 2026-01-02 | Implemented (Phase 3) | 7a8c5a1 |

**What was built:**
Interactive API Explorer with 36 documented endpoints, auto-populate features, and short code resolution.

**Phase 3: Interactive API Explorer UI**

- New "API Explorer" accessible from Cog menu (⚙ → 🔌 API Explorer)
- Two-column layout: endpoint list (left) + request/response panel (right)
- 36 endpoints across 7 groups (180% of minimum 20 requirement)
- Endpoint groups:
  - Query API (10 endpoints)
  - Config (2 endpoints)
  - Projects (6 endpoints)
  - Recordings (6 endpoints)
  - Transcription (4 endpoints)
  - System (4 endpoints)
  - State (2 endpoints)

**Core Features:**

- Collapsible endpoint groups with expand/collapse
- HTTP method color coding (GET=green, POST=blue, PUT=yellow, DELETE=red)
- Smart parameter forms (dropdowns for enums, text/number inputs)
- Live request execution against localhost:5101
- Response display with status code and JSON formatting
- "Copy as cURL" generates curl command
- "Copy Response" copies JSON to clipboard

**Bonus Feature 1: Auto-populate Current Project**

- Project code parameters auto-filled with active project
- Eliminates repetitive typing for `:code` parameters
- Still manually editable for testing other projects
- Applies to: GET/POST/PUT endpoints with `:code` path param

**Bonus Feature 2: Short Code Resolution**

- All endpoints accept short codes (e.g., "c10") OR full codes (e.g., "c10-poem-epic-3")
- Resolution logic: Exact match → Prefix match → 404
- New utility: `server/src/utils/projectResolver.ts`
- Updated 13 route files with resolution:
  - 7 query routes (projects.ts, recordings.ts, transcripts.ts, chapters.ts, images.ts, export.ts, inbox.ts)
  - 2 main routes (projects.ts, state.ts)
  - 4 specialized routes (transcriptions.ts, chapters.ts, s3-staging.ts, shadows.ts)

**Bonus Feature 3: Comma-delimited Segments Filter**

- New `segments` parameter for transcripts endpoint
- Usage: `GET /api/query/projects/:code/transcripts?segments=1,2,3`
- Returns only recordings matching specified segment numbers
- Example: `segments=1,5,10` returns all X-1, X-5, X-10 recordings

**UX Polish:**

- Required parameters pre-filled with example values
- Optional parameters empty with placeholder hints
- Enum parameter simplification (include: "content" dropdown)
- Error messages displayed clearly

**Files created:**

- `client/src/components/ApiExplorer.tsx` (418 lines)
- `shared/apiRegistry.ts` (650 lines) - 36 endpoint definitions
- `server/src/utils/projectResolver.ts` (82 lines) - Short code resolution

**Files modified:**

- `client/src/App.tsx` - Navigation integration (Cog menu + tab routing)
- 13 route files with short code resolution
- `docs/prd/fr-119-api-documentation-testing.md` - Completion notes

**Git commit:**

- Hash: 7a8c5a1
- Message: "feat(FR-119): API Explorer with auto-populate and short code support"
- Stats: 13 files changed, 1,850 insertions(+), 67 deletions(-)

**User impact:**

- Developers can test APIs without Postman/curl
- Auto-populate saves typing for project-specific endpoints
- Short codes (c10) work everywhere, not just full codes
- Segment filtering enables granular transcript queries

**Note:** Phase 1 (documentation) was already complete via `docs/architecture/api-reference.md`. Phase 2 (type consolidation) was skipped as optional.

---

### FR-123: Watch Panel Enhancements

| Date       | Change      | Commit |
| ---------- | ----------- | ------ |
| 2026-01-02 | Implemented | -      |

**What was built:**
Unified Watch panel controls with park/unpark actions and per-segment annotations for better video review workflow.

**Part 1: Consolidated Navigation**

- Moved Previous/Next buttons from above video to controls bar below
- Clean single-line layout: [← Prev] [▶ Play] [→ Next] filename (X/Y) [tags] [toggles]
- All controls in one visual location (better UX)

**Part 2: Park/Unpark in Watch Panel**

- Park button added to controls bar (between navigation and filename)
- Visual states:
  - Active: Gray "Park →" button
  - Parked: Pink "← Unpark" button
- Toast notifications on state changes
- Uses existing FR-120 mutations

**Part 3: Per-Segment Annotations**

- Optional note field appears when recording is parked
- Edit/save/cancel workflow
- Stored in `.flihub-state.json` under `recordings[filename].annotation`
- Persists across navigation and sessions
- Real-time updates via Socket.io

**Example annotation in state file:**

```json
{
  "recordings": {
    "05-1-setup.mov": {
      "parked": true,
      "annotation": "Save for SKOOL advanced module"
    }
  }
}
```

**Files modified:**

- `shared/types.ts` - Added `annotation?: string` to RecordingState, RecordingFile, QueryRecording
- `server/src/utils/projectState.ts` - Added `getRecordingAnnotation()` helper
- `server/src/routes/index.ts` - Added annotation to recordings endpoint
- `server/src/routes/query/recordings.ts` - Added annotation support
- `server/src/routes/query/export.ts` - Added annotation support
- `server/src/routes/state.ts` - Socket.io events for real-time updates
- `client/src/components/WatchPage.tsx` - Full UI implementation

**UX Benefits:**

- Single eye position for all controls (no more jumping between top/bottom)
- Make park decisions while watching (instead of switching to Recordings panel)
- Capture reasoning immediately ("why did I park this?")
- Annotations persist and travel with recording state

---

### FR-125: Config & EditPrep Consolidation

| Date       | Change      | Commit |
| ---------- | ----------- | ------ |
| 2026-01-02 | Implemented | -      |

**What was built:**
Consolidated Gling preparation features into Export panel with split dictionary display and inline project dictionary editing.

**Features:**

- Split dictionary display: Global (config.json) / Project (.flihub-state.json) / Combined (merged)
- Three copy buttons for each dictionary type
- Inline project dictionary editing with Save/Cancel buttons
- Project dictionary removed from Config panel (kept Global only)
- EditPrep modal deleted (redundant after FR-124)

**Files modified:**

- `client/src/components/ExportPanel.tsx` - Added dictionary split display, editing, 3 copy buttons
- `client/src/components/ConfigPanel.tsx` - Removed project dictionary section
- `client/src/App.tsx` - Removed EditPrep menu item and modal

**Files deleted:**

- `client/src/components/EditPrepPage.tsx` - No longer needed

**API changes:** None - existing endpoints work as-is

**User impact:**

- One location for all Gling prep (Export panel)
- More flexible dictionary copying (can copy global/project separately)
- Cleaner Config page (only global settings)

---

### FR-124: Export Panel Enhancements

| Date       | Change      | Commit |
| ---------- | ----------- | ------ |
| 2026-01-02 | Implemented | -      |

**What was built:**
Smart folder creation, edit folders management, and Gling prep info in Export panel.

**Features:**

- Smart Open/Create button (detects folder existence, prevents errors)
- Edit Folders section with ✓/○ status indicators
- Individual Create/Open buttons per folder
- "Create All Folders" convenience button
- Collapsible Gling Prep Info section
- Gling filename with copy button
- Dictionary words with count and copy button

**Files modified:**

- `server/src/routes/edit.ts` - Single folder creation endpoint
- `client/src/components/ExportPanel.tsx` - UI enhancements
- `client/src/hooks/useEditApi.ts` - Single folder mutation hook

**New API:** `POST /api/edit/create-folder`

---

### FR-122: Export Panel

| Date       | Change      | Commit |
| ---------- | ----------- | ------ |
| 2026-01-02 | Implemented | -      |

**What was built:**
New "Export" tab for preparing recordings for Gling AI, with file selection and copy operations.

**Files created:**

- `client/src/components/ExportPanel.tsx`
- `server/src/routes/export.ts`

**Features:**

- Show Parked toggle (default: OFF)
- File selection with checkboxes (non-parked selected by default)
- Chapter-level Select/Deselect All buttons
- Color-coded rows (blue=selected, pink=parked, gray=unselected)
- Copy File List - copies paths to clipboard
- Prepare for Gling - copies files to edit-1st folder
- Open Folder button

**API:** `POST /api/export/copy-to-gling`

**Known issue:** Open Folder errors if folder doesn't exist (FR-124)

---

### FR-121: Parked State in Watch Panel

| Date       | Change      | Commit |
| ---------- | ----------- | ------ |
| 2026-01-02 | Implemented | -      |

**What was built:**
PARKED badge and filtering for Watch panel, matching FR-120's pink styling.

**Changes to WatchPage.tsx:**

- State: `showParked` with localStorage persistence
- Filtering: `groupByChapterWithTiming`, `sortedRecordings`, `mostRecentRecording` respect toggle
- UI: Pink row styling (`bg-pink-50`), PARKED badge, toggle button next to Safe

**Visual consistency:** Same UX pattern as SAFE feature.

---

### FR-120: Parked Recording State

| Date       | Change      | Commit |
| ---------- | ----------- | ------ |
| 2026-01-02 | Implemented | -      |

**What was built:**
Third recording state "Parked" for clips that are good content but not for this edit.

**Backend:**

- Types: Added `parked?: boolean` to RecordingState, `isParked: boolean` to RecordingFile/QueryRecording
- State management: `isRecordingParked()`, `setRecordingParked()`, `getParkedRecordings()`
- API routes: `POST /api/recordings/park`, `POST /api/recordings/unpark`
- Query endpoints return `isParked` flag

**Frontend:**

- API hooks: `useParkRecording()`, `useUnparkRecording()`
- RecordingsView: Pink background (`bg-pink-50`), show/hide toggle, per-file and chapter-level actions
- Stats display: "(X active, Y safe, Z parked)"

**Files modified:**

- `shared/types.ts`
- `server/src/utils/projectState.ts`
- `server/src/routes/index.ts`
- `server/src/routes/query/recordings.ts`
- `server/src/routes/query/export.ts`
- `client/src/hooks/useApi.ts`
- `client/src/components/RecordingsView.tsx`

---

### FR-73: Template Visibility Rules

| Date       | Change      | Commit |
| ---------- | ----------- | ------ |
| 2026-01-02 | Implemented | -      |

**What was built:**
Chapter-based filtering for common name templates, plus Config UI for editing filter rules.

**Part 1: Filtering Logic**

- Added `ChapterFilter` interface to `shared/types.ts`
- Extended `CommonName` with `chapterFilter?: 'all' | ChapterFilter`
- Template pills on Incoming page now filter by current chapter value
- Support for `"all"`, `{ max }`, `{ min }`, `{ min, max }` filters

**Part 2: Config UI**

- Refactored Common Names from pills to rows
- Each row: ▲/▼ reorder, name, dropdown, custom inputs (if needed), delete
- Dropdown presets: All chapters, Early (1-4), Late (10+), Custom
- All changes auto-save immediately

**Bonus:** ▲/▼ reorder buttons to control display order on Incoming page

**Files modified:**

- `shared/types.ts` - ChapterFilter type, extended CommonName
- `client/src/components/NamingControls.tsx` - Filter function, useMemo for filtered list
- `client/src/components/ConfigPanel.tsx` - Row-based Common Names UI with dropdowns

---

### FR-69: Header Dropdown Menus (Discovered Already Implemented)

| Date       | Change                                              | Commit |
| ---------- | --------------------------------------------------- | ------ |
| 2026-01-01 | Discovered already implemented during backlog audit | -      |

**What was discovered:**
HeaderDropdown component exists with FR-69 comments. Used in App.tsx for:

- Settings dropdown (gear icon) - Config, Mockups
- Project actions dropdown (ellipsis) - Copy for Calendar, Copy Path, Open in Finder

**Files:**

- `client/src/components/HeaderDropdown.tsx` (created)
- `client/src/App.tsx` (uses HeaderDropdown)

---

### FR-80: Enhanced Project List & Stage Model (Discovered Already Implemented)

| Date       | Change                                                | Commit |
| ---------- | ----------------------------------------------------- | ------ |
| 2026-01-01 | Discovered implemented via FR-82 during backlog audit | -      |

**What was discovered:**
All FR-80 functionality was implemented as part of FR-82: Project List UX Fixes (2025-12-15).

- 8-stage model with STAGE_DISPLAY config
- InboxIndicator, AssetsIndicator, ChaptersIndicator components
- Click handlers navigate to relevant tabs
- Stage dropdown for manual changes

See FR-82 changelog entry for full implementation details.

---

### FR-118: Project-Specific Gling Dictionary

| Date       | Change      | Commit |
| ---------- | ----------- | ------ |
| 2026-01-02 | Implemented | -      |

**What was built:**
Project-specific dictionary words that merge with global dictionary, plus UX improvements for dictionary management.

1. **Project Dictionary Storage**
   - Added `glingDictionary` field to ProjectState (`.flihub-state.json`)
   - New endpoint: `PATCH /api/projects/:code/state/dictionary`

2. **Dictionary Merge**
   - First Edit Prep now merges global + project dictionaries (deduped, sorted)
   - Returns both individual and merged dictionaries

3. **Config Panel UI**
   - Renamed "Gling Dictionary Words" to "Global Dictionary Words"
   - Added "Project Dictionary Words" textarea (shows project code, disabled when no project)
   - Added "Copy all" button - copies merged dictionary to clipboard

4. **Common Names Auto-Save**
   - Add/delete now saves immediately (no need to click Save button)
   - Updated help text to indicate auto-save behavior

**Files modified:**

- `shared/types.ts` - Added glingDictionary to ProjectState
- `server/src/utils/projectState.ts` - Updated write + added helper
- `server/src/routes/state.ts` - Added PATCH dictionary endpoint
- `server/src/routes/edit.ts` - Merge dictionaries in /prep
- `client/src/hooks/useApi.ts` - Added useProjectState, useUpdateProjectDictionary
- `client/src/components/ConfigPanel.tsx` - Added project dictionary UI

---

### FR-54: Naming Template Bugs (Discovered Already Fixed)

| Date       | Change                                                 | Commit |
| ---------- | ------------------------------------------------------ | ------ |
| 2026-01-01 | Discovered all 4 bugs already fixed during code review | -      |

**What was discovered:**
Code review revealed all 4 naming template bugs had been fixed incrementally during previous development work. The PRD was not updated at the time.

**Bugs confirmed fixed:**

1. **Custom tag cleared after rename** - `handleRenamed` in App.tsx no longer clears customTag
2. **Tags appearing in suggested name** - `stripTrailingTags()` in shared/naming.ts removes uppercase tags
3. **Sequence limited to single digit** - Input now accepts 3 digits (slice(0, 3), maxLength={3})
4. **Custom tag input too narrow** - Width increased from w-16 to w-24, helpful title added

**Evidence:** Comments referencing FR-54 found in App.tsx (line 168), NamingControls.tsx (line 114), and shared/naming.ts (lines 161, 231).

---

### FR-114: Projects Page - Transcript Quick Access (Phase 1)

| Date       | Change              | Commit |
| ---------- | ------------------- | ------ |
| 2026-01-01 | Phase 1 Implemented | -      |

**What was built:**
One-click transcript copy from the Projects panel.

1. **New API endpoint** - `GET /api/query/projects/:code/transcript/text`
   - Reads all transcript `.txt` files from the project
   - Sorts by chapter/sequence order
   - Returns combined plain text

2. **Copy button in UI** - 📋 icon on each project row
   - Disabled (grayed) when project has 0% transcripts
   - On click: fetches transcript -> copies to clipboard -> shows toast with char count

**Bug fix during implementation:**

- Had to use `API_URL` (`http://localhost:5101`) instead of relative URL, since Vite dev server doesn't proxy API requests to the backend.

**Files modified:**

- `server/src/routes/query/projects.ts` - New transcript text endpoint
- `client/src/components/ProjectsPanel.tsx` - Copy button per row

**Phases 2-3 (Multi-Select):** Future work - enables bulk transcript operations.

---

### FR-113: Edit Prep Path Fix & Folder Restructure

| Date | Change | Commit |
| ---- | ------ | ------ |
