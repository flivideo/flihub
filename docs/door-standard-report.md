# Door standard, FliHub (option a), 1 Dec 2026

Branch `door-standard`, not merged. Words: **verb** = one named action; **door** = `POST /api/rpc`; **★** = person only; **token** = a secret made at each start.

## Done
- **Hold**: old copy-only route removed. Hold now copies, checks, **deletes the heavy local files**; ★ and guarded.
- **Guard**: runs only on a folder with `throwaway` in its name AND a file `.flihub-allow-hold-delete` inside. No global switch (it would open every real project). Also refuses links out of the project and `dryRun`.
- fli-core v0.51.1. `control.json` (port + token, 0600). `human:*` needs the token; every refused name answers 400/403.
- ★ enforced for 8 verbs (the 7 declared + Hold). Every verb in the table runs on `/api/rpc`, handed to its route in memory. `rpc.discover`.
- Wrong token or name: JSON-RPC refusal, recorded as `agent:anonymous`, no inputs. The screen sends its token.

## Try Hold once (David)
1. After merge and restart, make `<projects root>/z99-throwaway-hold/recordings/` with a copy of any clip, plus the empty file `.flihub-allow-hold-delete`.
2. In FliHub open that project's storage panel, press Hold. Expect: clip gone locally, present on the holding drive; Restore brings it back.

## What changes for callers
- On real projects the **Hold button now refuses** (before: copied only). Batch offload still copies.
- `dryRun` on `/hold` is refused. Bare or agent callers can no longer do ★ verbs.

## Update in rollout
- FliStudio `chat/catalogue/flihub.json` (lists 2 verbs). Its launch door and Teletubby's lookup keep working (code reading).
- `flivideo:flihub` skill: mention `/api/rpc` and the token; its calls need no change.

## Checks and limits
- Typecheck, api:check, client (408) and shared (119) tests pass. Server: `loopback` LAN test fails here and on main; 0–3 other tests fail at random per run, also on main.
- Browser checked on spare ports: screen ran ★ and Hold on a temp project; an agent name was refused. The live FliHub was not touched.
- Inputs are not checked by the door (D4). A program running as David can read the token. `DELETE /:code/local` and batch delete-local also delete files and are **not** ★ (not declared; worth a ruling).
