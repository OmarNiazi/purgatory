import { defineConfig, exports } from 'cf/config';
import * as entrypoint from './server/worker.ts' with { type: 'cf-worker' };

export default defineConfig({
  worker: {
    name: 'purgatory',
    compatibilityDate: '2026-10-01',
    entrypoint,
    assets: { runWorkerFirst: ['/ws'] },
    exports: { LawnRoom: exports.durableObject({ storage: 'sqlite' }) },
    // Errors only. Invocation logs would add an entry for every move a player makes.
    observability: { logs: { enabled: true, invocationLogs: false } },
  },
});
