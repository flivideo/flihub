/**
 * The app's own Vite config, its own dependency cache, "Demo copy" in the browser tab, and the code editor served from
 * node_modules: the app's editor library fetches it from a public CDN, and the demo calls nothing outside but fonts.
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { mergeConfig } from 'vite';
import base from '../client/vite.config';

const MONACO = path.resolve(
  import.meta.dirname,
  '..',
  'node_modules',
  'monaco-editor',
  'min',
  'vs'
);
const AT = '/__demo/monaco';

const localEditor = {
  name: 'fli-demo-local-editor',
  enforce: 'pre',
  configureServer(server) {
    // The design mock-ups (Mockups in the menu) name real projects, so the demo does not serve them.
    server.middlewares.use((req, res, next) => {
      let asked = '';
      try {
        asked = path.posix.normalize(decodeURIComponent(req.url.split('?')[0])).toLowerCase();
      } catch {
        // not an address: refused below
      }
      if (asked && !/^\/+(mochaccino|mocks)(\/|$)/.test(asked)) return next();
      res.statusCode = 404;
      res.end('Not in the demo copy.');
    });
    server.middlewares.use(AT, (req, res, next) => {
      const file = path.join(MONACO, decodeURIComponent(req.url.split('?')[0]));
      if (!file.startsWith(MONACO + path.sep) || !existsSync(file) || !statSync(file).isFile())
        return next();
      res.setHeader('content-type', file.endsWith('.css') ? 'text/css' : 'text/javascript');
      createReadStream(file).pipe(res);
    });
  },
  transform(code, id) {
    if (!id.endsWith('/components/DeveloperDrawer.tsx')) return;
    return `import { loader as demoLoader } from '@monaco-editor/react';\ndemoLoader.config({ paths: { vs: '${AT}' } });\n${code}`;
  },
};

export default mergeConfig(base, {
  root: path.resolve(import.meta.dirname, '..', 'client'),
  cacheDir: path.join(process.env.FLI_DEMO_DIR, 'run', 'vite-cache'),
  plugins: [
    localEditor,
    {
      name: 'fli-demo-title',
      transformIndexHtml: (html) =>
        html.replace(/<title>(.*?)<\/title>/, '<title>$1 — Demo copy</title>'),
    },
  ],
});
