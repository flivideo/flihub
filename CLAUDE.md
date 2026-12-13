# CLAUDE.md

_True at a2f41ff (13 Dec 2026). Sections cut from this file live in `docs/agent-notes/`, text unchanged (index at the foot)._

---

## Quick Reference

- `/progress` status · `/po` requirements · `/dev` implementation · `/uat` acceptance · `/jan` WSL collaborator
- `docs/backlog.md` active requirements · `docs/changelog.md` what is implemented · `docs/kdd/` learnings

## ⭐ Rebuild input — read before trusting the April specs

`docs/rebuild-2026/requirements-archaeology-2026-09.md` is the consolidated survey of what
this codebase ACTUALLY does (2026-09 sessions): every finding marked defect/deliberate/unknown
with file:line, the Jan-exit deprecation cluster, and the held-recommendations queue awaiting
David. A rebuild or archaeology session starts THERE. Companions:
`docs/architecture/project-codes.md`, `docs/architecture/edit-folders.md`,
`docs/deprecation/shadow-recordings-inventory.md`.

**System context**: [docs/SYSTEM.md](docs/SYSTEM.md) is the human comprehension narrative (supersedes the legacy `CONTEXT.md`, now `docs/archive/CONTEXT-legacy.md`). Agent notes are imported below:

@docs/AGENT-NOTES.md

FliHub is a TypeScript app (npm workspaces: `client/` React 19 + Vite, `server/` Express + Socket.io + chokidar,
`shared/`) for video recording workflows: it watches Ecamm Live recordings, lets you name and organise them, and
manages the project folders. Ports: client 5100, server 5101.

## Rules that bite every session

- **Dev server: check before starting.** `lsof -i :5100 | grep LISTEN` and `:5101`. If up, do not restart it, change
  ports or kill it unless asked. Start detached with `overmind start -D`; **never** background `./start.sh`
  (its EXIT trap deletes `.overmind.sock`). `overmind restart server|client` recycles one process.
  Orphan recovery and the two launch modes: [dev-server](docs/agent-notes/dev-server.md). Other Overmind apps run
  here (AngelEye, Captain's Log): never `pkill overmind`; confirm the process cwd first.
- **A refusal that looks like success is a defect.** When an operation declines, skips or no-ops, the response and UI
  must say which. FliHub has no log file: server output is only in the Overmind pane (`overmind connect server`).
- **Live-instrument rule.** David uses FliHub during recording. Say in one line what is about to change (and that
  nodemon will recycle 5101 when touching `server/src/`) BEFORE the edit lands. Tests, types, docs are exempt.
  Both rules in full: [operating-rules](docs/agent-notes/operating-rules.md).
- **KDD is on you.** When you learn something non-obvious or fix a bug whose cause was not where you looked, capture it
  with `appydave:kadie` (reconcile against `docs/kdd/learnings.md` first, bump rather than duplicate).
- Handover hygiene: read `docs/backlog.md` before re-issuing a handover; update backlog and changelog immediately.
  ([documentation-and-po](docs/agent-notes/documentation-and-po.md))
- Machines: never use `.local` for the Philippines Macs (Tailscale only); the M2 does not run FliHub; Jan is he/him,
  user `janreyes`. Authority: `~/dev/ad/agent-os/ansible/inventory/hosts.yml`. ([machine-inventory](docs/agent-notes/machine-inventory.md))

## Commands

```bash
npm install            # all workspaces
npm run dev            # server (5101) and client (Vite)
npm run build          # server, then client
```

Commits: `kfeat` / `kfix` / `kchore` / `kdocs "message"`.

## Index of moved notes (text unchanged)

- [documentation-and-po](docs/agent-notes/documentation-and-po.md): docs layout, slash commands, PO practices.
- [dev-server](docs/agent-notes/dev-server.md): commands, launch modes, orphaned supervisor recovery.
- [architecture](docs/agent-notes/architecture.md): monorepo layout, naming conventions, project tree, socket events.
- [machine-inventory](docs/agent-notes/machine-inventory.md): the machine table.
- [operating-rules](docs/agent-notes/operating-rules.md): refusal rule, live-instrument rule.
- Pointers for AGENT-NOTES moved parts are at the foot of [docs/AGENT-NOTES.md](docs/AGENT-NOTES.md).
