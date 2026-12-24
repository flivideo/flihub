---
title: FliHub Rebuild 2026 — audit index
created: 2026-08-26
origin: Captain's Log capture B475 (2026-08-26 07:11)
---

# FliHub Rebuild 2026

Everything here was produced on **2026-08-26** in response to capture **B475**, in which David set out to
rebuild FliHub over many sessions — each session doubling as a video build-out — and asked for a deep
audit first:

The point of the audit: understand the problems before building. Architectural flaws matter more than bugs.

---

## Read in this order

| # | Document | What it is |
|---|---|---|
| 1 | **[NORTH-STAR.md](NORTH-STAR.md)** | What FliHub is for, what it is not, and the commitments the rebuild must honour. **§1 and §2 are load-bearing; §9 needs David's rulings.** |
| 2 | **[REBUILD-ROADMAP.md](REBUILD-ROADMAP.md)** | The long-horizon plan, as a season of episodes sized to one build session = one video. |
| 3 | **[NARRATION-GUIDE.md](NARRATION-GUIDE.md)** | For using the app and narrating it — B475's second input stream. What to notice, what to test, what only David can answer. |

The audit itself (28 reports and the dead-ends list) is archived privately since 2026-12-24.

---

## The five things to know

1. **The stall was a decision, not exhaustion.** On **2026-04-12**, four days before the last commit,
   a full rebuild spec was commissioned. Everything after that date was work on an app already
   condemned.

2. **Do not use the April specs as the build brief.** `docs/prd/flihub-v2-requirements.md` and
   `flihub-baku-spec.md` (2,423 lines) say *"replicate faithfully, don't strip features"* — the
   opposite of B475. They were generated from 50 commits when the repo had 193. **Mine them for the
   feature inventory only.**

3. **FliHub is already a service.** Six systems call it over HTTP; it calls two more outbound. The
   contract was never written down anywhere that holds.

4. **Three vague complaints turned out to have exact mechanical causes.** "Rename feels untrustworthy"
   → the preview and the writer use different sanitisers (L12). "The theme needs a consistency pass"
   → 153 elements apply a class that emits no CSS (L14). The whisper binary path keeps needing fixing
   → the config writer silently drops the key (L15/Finding 1).

5. **The keyboard layer was designed in January 2026 and never built.** `design-3 Command Palette
   Minimal` is already the spec.

---

## Method, and its limits

- **27 agents** across two workflows (discovery: 22, intent: 5), plus direct work against the running app.
- Every architecture strand was **adversarially verified** by a second agent instructed to refute it.
  That pass corrected counts downward (89→83, 86→84, 12→11) and **killed 4 sub-claims** in the server-domain
  strand alone. One of the main session's own early hypotheses — that seven socket listeners were dead —
  was refuted: six of the seven are emitted through a config-table indirection that literal grep cannot see.
- **What this audit did not do:** it did not run the test suite, did not exercise the app through the UI
  beyond read-only screenshots, and did not test the multi-machine relay against Jan's or Mary's machines.
  Claims about runtime behaviour derived from source are marked as such in each report.
- The working tree had **uncommitted changes** to `ProjectListToolbar.tsx`, `projectFilters.ts` and its
  test throughout. Findings touching those files are flagged as needing a re-check against a clean tree.
