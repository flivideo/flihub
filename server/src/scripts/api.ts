/** `npm run api` writes api/openrpc.json from the route table; `npm run api:check` fails if it is stale. */
import fs from 'fs';
import { fileURLToPath } from 'url';
import { manifestText } from '../events/manifest.js';

const file = fileURLToPath(new URL('../../../api/openrpc.json', import.meta.url));
if (process.argv.includes('--check')) {
  if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== manifestText()) {
    console.error('api/openrpc.json is stale: run `npm run api`');
    process.exit(1);
  }
  console.log('api/openrpc.json is up to date');
} else {
  fs.writeFileSync(file, manifestText());
  console.log(`wrote ${file}`);
}
