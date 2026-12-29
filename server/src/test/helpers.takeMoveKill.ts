// Run as its own process by the take-move tests: does one move (or undo) and kills itself with SIGKILL at a named
// point, so nothing gets to tidy up. argv: a JSON { world, input | undo, point, step }.
import { moveTakes, undoMove, type MovePoint } from '../utils/takeMove.js';
import { deps, type World } from './helpers.takeMove.js';

const job = JSON.parse(process.argv[2]!) as {
  world: World;
  input?: Parameters<typeof moveTakes>[0];
  undo?: boolean;
  point: MovePoint;
  step: number;
};

const d = deps(job.world, {
  hook: (point, step) => {
    if (point === job.point && step === job.step) process.kill(process.pid, 'SIGKILL');
  },
});

if (job.undo) await undoMove(undefined, d);
else await moveTakes(job.input!, d);
