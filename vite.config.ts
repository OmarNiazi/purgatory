import { cloudflare } from '@cloudflare/vite-plugin';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [cloudflare()],
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
  environments: {
    client: {
      build: {
        // three.js changes far less often than the game, so returning players keep it cached.
        rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three/ }] } } },
        chunkSizeWarningLimit: 700,
      },
    },
  },
});
