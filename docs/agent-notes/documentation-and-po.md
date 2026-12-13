---
status: moved verbatim from CLAUDE.md (topo-04, 13 Dec 2026)
---

# FliHub agent notes: documentation layout, slash commands, PO practices

Moved out of the always-on file, text unchanged.

## Project Overview

FliHub is a TypeScript application for managing video recording workflows. It watches for new recordings from Ecamm Live, provides a web UI for naming/organizing files, and manages project assets.

## Documentation

All documentation lives in `docs/`:

```
docs/
├── prd/              # Feature specs (FR-8, FR-30, etc.)
├── architecture/     # API reference, patterns, sockets
├── guides/           # Setup guides, troubleshooting
├── archive/          # Completed requirements (historical)
├── backlog.md        # Active requirements
├── changelog.md      # Implementation history
└── README.md         # Documentation index
```

**Key files:**

- `docs/backlog.md` - Current FRs/NFRs with status
- `docs/prd/*.md` - Detailed feature specifications
- `docs/architecture/patterns.md` - Code conventions
- `docs/kdd/` - Learnings + patterns (KDD). **Mandatory:** when you learn something non-obvious,
  hit a gotcha twice, or fix a bug whose cause wasn't where you looked, capture it via the
  `appydave:kadie` skill before moving on — reconcile against `docs/kdd/learnings.md` first,
  bump rather than duplicate. No hook fires this; it is on you.

## Slash Commands

| Command     | Purpose                                        |
| ----------- | ---------------------------------------------- |
| `/po`       | Product Owner - requirements, specs, handovers |
| `/dev`      | Developer - implementation                     |
| `/uat`      | User acceptance testing                        |
| `/progress` | Quick project status check                     |
| `/jan`      | WSL collaborator support                       |

## PO Practices

**Handling Developer Handovers:**

Due to context limits, conversations may be split across sessions. Before issuing a handover to the developer:

1. **Check backlog status first** - Read `backlog.md` to see if the FR is already marked `✓ Complete`
2. **If complete** - Ask for sign-off verification instead of re-issuing the handover
3. **If pending** - Proceed with standard handover

**When receiving completion handovers:**

- Update `backlog.md` and `changelog.md` immediately before context splits
- Don't batch multiple completion updates

**When resuming from summary:**

- Re-read `backlog.md` to get accurate current state before taking action
