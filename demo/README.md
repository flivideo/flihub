# Demo copy, for filming

A second FliHub with made-up projects only, on its own ports and data. The one sign on screen is "Demo copy" in the
browser tab title.

| Command (from the repo root)      | What it does                                                                                                  |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `node demo/demo.mjs start`        | Starts it at <http://localhost:5360> (server 5361). The first start makes the made-up data (a minute or two). |
| `node demo/demo.mjs stop`         | Stops it. Only the processes it started. The data stays.                                                      |
| `node demo/demo.mjs reset flihub` | Puts the made-up start state back (`flihub` is the only set, so `reset` does the same).                       |
| `node demo/demo.mjs fourth`       | Off camera, during the run: `take-d.mp4` arrives in Incoming.                                                 |
| `node demo/demo.mjs status`       | Which set is loaded, running or stopped, both ports, process ids.                                             |
| `node demo/demo.mjs health`       | `{"server":true,"client":true}`; exit 1 unless both answer.                                                   |
| `node demo/demo.mjs prove`        | Evidence that the fence holds. Restarts and resets the copy and drives a headless browser: not while filming. |
| `node --test demo/*.test.mjs`     | The unit tests for the fence and the commands.                                                                |

Needs: macOS, `npm install` done, `ffmpeg`, `say`, and a FliStudio checkout beside this one with its `node_modules`
(its Playwright draws the pictures).

## What is in it

Data is in `~/fli-demo/flihub/`, nowhere else. Brand "Northlight Studio", presenter "Robin", one project,
`e99-sourdough-demo`, with three takes of one intro waiting in Incoming (`take-a`, `take-b`, `take-c`).

- `reset` rebuilds from `story.mjs` and `art.mjs`: pictures are drawn, clips are made with `ffmpeg` and `say`.
- Never press the orange **Trash** button while filming: it deletes the discarded takes for good.

## The fence

Checked at every start; any fault and it refuses (`fence.mjs`): every brand folder inside `~/fli-demo`, ports that are
no live app's, a HOME that is not the real one, other services off or stubbed, no credential in the environment. The servers also run under `sandbox-exec`: they cannot write outside the demo folder (and Vite's build
caches), cannot read any file or folder under `/Users` but the demo, this checkout and node, cannot signal a process
that is not theirs, and cannot connect anywhere but their own
ports. The browser itself still loads Google Fonts. `reset` and a first start empty only a folder that holds its own
`.fli-demo-marker`.

## The cursor story

`cursor/` keeps the third take, brings in the fourth, starts chapter two, titles a chapter, parks a take and unparks
it, and ends with the cursor away from Delete. With the copy freshly reset, using the driver kit in the FliStudio
checkout beside this one:

```bash
node ../flistudio/modules/show-pilot/driver-kit/src/cli.mjs run --story "$PWD/demo/cursor/story.json" \
  --adapter "$PWD/demo/cursor/adapter.mjs" --out ~/dev/scratch/demo-shots/story --video ~/dev/scratch/demo-shots/story.mp4
```

Run it from the FliStudio checkout if Playwright is not found. Run `reset` afterwards.
