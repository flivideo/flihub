/** The driver-kit adapter for the cursor story on the demo copy (which must be running). Checks read the demo's disk. */
import { readFileSync, readdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const API = 'http://localhost:5361';
const DATA = path.join(os.homedir(), 'fli-demo', 'flihub', 'home', 'dev', 'video-projects');
const files = () => readdirSync(DATA, { recursive: true }).map(String);
const recordings = async () => (await (await fetch(`${API}/api/recordings`)).json()).recordings;
const until = async (look) => {
  let seen;
  for (let i = 0; i < 40; i++) {
    seen = await look();
    if (seen === true) return { ok: true };
    await new Promise((r) => setTimeout(r, 250));
  }
  return { ok: false, detail: JSON.stringify(seen).slice(0, 600) };
};
const take = (parked) =>
  until(async () => {
    const all = await recordings();
    return all.some((x) => x.isParked === parked) && (parked || !all.some((x) => x.isParked))
      ? true
      : all;
  });

export default () => ({
  baseUrl: 'http://localhost:5360',
  steps: {
    async enter({ driver, page }) {
      await page.keyboard.press('Enter');
      await driver.rest(1200);
    },
  },
  checks: {
    filed: () =>
      until(() => files().some((f) => /hub\/recordings\/05-1-demo\.mov$/.test(f)) || files()),
    titled: () =>
      until(() =>
        files()
          .filter((f) => f.endsWith('.json'))
          .some((f) => readFileSync(path.join(DATA, f), 'utf8').includes('Sound off'))
          ? true
          : files().filter((f) => f.endsWith('.json'))
      ),
    parked: () => take(true),
    unparked: () => take(false),
  },
});
