---
status: moved verbatim from docs/AGENT-NOTES.md (topo-04, 13 Dec 2026)
---

# FliHub agent notes: Before you build: look in fli-core first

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
