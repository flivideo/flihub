---
status: moved verbatim from CLAUDE.md (topo-04, 13 Dec 2026)
---

# FliHub agent notes: architecture, key concepts, real-time events

Moved out of the always-on file, text unchanged.

## Architecture

**Monorepo Structure** (npm workspaces):

- `client/` - React 19 + Vite + TailwindCSS v4
- `server/` - Express + Socket.io, file watchers (chokidar)
- `shared/` - TypeScript types and utilities

**Server (`server/src/`)**:

- `index.ts` - Express app setup, Socket.io, config management
- `WatcherManager.ts` - File watcher management
- `routes/index.ts` - Recording rename, project management
- `routes/assets.ts` - Image asset management
- `routes/thumbs.ts` - YouTube thumbnail management
- `routes/system.ts` - System operations (open Finder)

**Client (`client/src/`)**:

- `App.tsx` - Main app with tab navigation
- `hooks/useSocket.ts` - Socket.io connection
- `hooks/useApi.ts` - React Query hooks
- `components/` - UI components

**Shared (`shared/`)**:

- `types.ts` - TypeScript interfaces
- `naming.ts` - Naming validation and parsing
- `paths.ts` - Path utilities
- `constants.ts` - Shared constants

## Key Concepts

**Recording Naming Convention**: `{chapter}-{sequence}-{name}-{tags}.mov`

- Chapter: 2 digits (01-99)
- Sequence: 1+ digits (1, 2, 3...)
- Name: kebab-case descriptive name
- Tags: optional uppercase tags (CTA, SKOOL)
- Example: `10-5-intro-CTA.mov`

**Image Asset Naming**: `{chapter}-{seq}-{imgOrder}{variant}-{label}.{ext}`

- Example: `05-3-2a-workflow.png`

**Project Directory Structure**:

```
project-root/
├── recordings/           # Named video recordings (.mov/.mp4)
│   ├── -safe/            # Protected recordings
│   └── -chapters/        # Generated chapter videos (FR-58)
├── recording-shadows/    # Low-res video shadows for collaborators (FR-83)
├── recording-transcripts/# Whisper transcripts (.txt + .srt)
├── inbox/                # Incoming content staging (FR-59)
│   ├── raw/              # Dumps, notes, links
│   ├── dataset/          # Structured data
│   └── presentation/     # HTML visual assets
├── assets/
│   ├── images/           # Assigned image assets + prompts
│   └── thumbs/           # YouTube thumbnails
├── final/                # Final edited video + SRT
└── s3-staging/           # Files shared with editor via S3
```

**Configuration** (`server/config.json`):

- `watchDirectory` - Where Ecamm Live saves recordings
- `projectDirectory` - Current active project path
- `availableTags` - Tags available for recordings
- `commonNames` - Quick-select names with autoSequence rules
- `imageSourceDirectory` - Where to look for incoming images

## Real-time Updates

Socket.io events:

- `file:new`, `file:deleted`, `file:renamed` - Recording changes
- `recordings:changed` - Recording folder changes
- `assets:incoming-changed`, `assets:assigned-changed` - Image changes
- `thumbs:changed`, `thumbs:zip-added` - Thumbnail changes
- `projects:changed` - Project folder changes
