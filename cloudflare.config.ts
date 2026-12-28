import { defineConfig, exports } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'fast-campus',
    compatibilityDate: '2026-10-01',
    entrypoint: 'server/worker.ts',
    assets: { runWorkerFirst: ['/ws'] },
    exports: { LawnRoom: exports.durableObject({ storage: 'sqlite' }) },
  },
});
