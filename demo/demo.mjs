#!/usr/bin/env node
/** `node demo/demo.mjs start|stop|status|health|reset|prove` — see demo/README.md. */
import { spec } from './app.mjs';
import { main } from './run.mjs';

await main(spec);
