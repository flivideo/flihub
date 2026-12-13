---
status: moved verbatim from docs/AGENT-NOTES.md (topo-04, 13 Dec 2026)
---

# FliHub agent notes: Scope limits

- Does NOT write `fli.studio.json`, `brands.json` or any `fli.<app>…json` decision file.
- Does NOT sync machines, generate chapter videos (410) or generate shadows.
- Does NOT rename or move projects. A project's identity is its folder name.
- Does NOT transcribe. FliTools (:7161) is the only transcriber (B584, David 2026-09-27). FliHub queues,
  calls it (`utils/flitoolsClient.ts`), and shows `health.suspect`. `whisper*` config and
  `glingDictionary` no longer reach any engine; words come from the suite word store in FliTools.

