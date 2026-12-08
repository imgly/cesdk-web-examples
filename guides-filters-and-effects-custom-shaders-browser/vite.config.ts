import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rolldownOptions: {
      tsconfig: false
    }
  },
  plugins: [
    {
      name: 'shader-example-notices',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'THIRD_PARTY_NOTICES.md',
          source: readFileSync(
            new URL('./shaders/THIRD_PARTY_NOTICES.md', import.meta.url),
            'utf8'
          )
        });
      }
    }
  ],
  server: {
    port: 5173
  }
});
