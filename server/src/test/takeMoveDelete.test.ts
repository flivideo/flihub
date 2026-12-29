// Delete project and a move refuse each other (routes/projects.ts). Real temp folders.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import fs from 'fs-extra';
import path from 'node:path';
import type { Config } from '../../../shared/types.js';
import { createProjectRoutes } from '../routes/projects.js';
import { moveTakes } from '../utils/takeMove.js';
import { deps, makeWorld, rec, take, type World } from './helpers.takeMove.js';

let w: World;
beforeEach(() => {
  w = makeWorld();
  take(w.p1, '01-1-a');
});
afterEach(() => fs.removeSync(w.dir));

const app = () => {
  const a = express();
  a.use(express.json());
  a.use(
    '/api/projects',
    createProjectRoutes(
      () => ({ projectsRootDirectory: w.root }) as Config,
      () => {}
    )
  );
  return a;
};

describe('delete project while takes are moving', () => {
  it.each(['p01-source', 'p02-target'])(
    'refuses %s, and the moved take is there afterwards',
    async (code) => {
      let answer: Promise<request.Response> | undefined;
      await moveTakes(
        { from: 'p01-source', to: 'p02-target', takes: ['01-1-a.mov'] },
        deps(w, {
          settleMs: 0,
          hook: (point) => {
            if (point === 'start' && !answer)
              answer = Promise.resolve(
                request(app()).delete(`/api/projects/${code}`).send({ confirmationCode: code })
              );
          },
        })
      );
      const res = await answer!;
      expect(res.status).toBe(409);
      expect(res.body.error).toContain('moving');
      expect(fs.existsSync(path.join(rec(w.p2), '01-1-a.mov'))).toBe(true);
    }
  );
});
