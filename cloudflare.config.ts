import { bindings, defineConfig } from 'cf/config';
import * as entrypoint from './src/worker/index.ts' with { type: 'cf-worker' };

export default defineConfig({
  worker: {
    name: 'albums',
    compatibilityDate: '2026-11-27',
    entrypoint,
    assets: {
      notFoundHandling: 'single-page-application',
      runWorkerFirst: ['/api/*'],
    },
    env: {
      DB: bindings.d1({
        id: 'a9d52419-1b4d-41d8-9d1d-3d874fa08a9b',
        name: 'albums-db',
      }),
      ADMIN_TOKEN: bindings.secret(),
    },
  },
});
