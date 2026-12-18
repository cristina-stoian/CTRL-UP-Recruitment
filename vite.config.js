import { defineConfig, loadEnv } from 'vite';
import { seoMetadata } from './seo.config.js';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const pages = ['admin/index','index','companies','candidates','approach','about','resources','contact','privacy','hiring-request','request-proposal','partnership','talent-network','book-a-call'];

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, root, 'CTRLUP_');
  return {
    appType: "mpa",
    plugins: [react(), seoMetadata(mode), {
      name: 'privacy-consent-wording',
      generateBundle() {
        this.emitFile({type: 'asset', fileName: 'api/privacy-terms.json',
          source: readFileSync(resolve(root, 'src/privacy-terms.json'))});
      },
    }],
    server: {
      proxy: {
        '/api': {
          target: env.CTRLUP_PHP_ORIGIN || 'http://127.0.0.1:8787',
          rewrite: path => path.replace(/^\/api\/(jobs|candidates\/register)\/?(?=\?|$)/, '/api/$1.php'),
        },
      },
      fs: {
        deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/*.php', '**/ctrlup-data/**', '**/server/**'],
      },
    },
    build: {rollupOptions: {input: Object.fromEntries(pages.map(page => [page, resolve(root, `${page}.html`)]))}},
  };
});
