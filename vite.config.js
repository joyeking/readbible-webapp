import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const realLocalBibleData = fileURLToPath(new URL('./src/data/localBibleData.js', import.meta.url));
const emptyLocalBibleData = fileURLToPath(new URL('./src/data/localBibleData.empty.js', import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiOnlyBibleData = env.VITE_BIBLE_DATA_MODE === 'api' || env.VITE_BIBLE_DATA_MODE === 'remote';

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '#localBibleData': apiOnlyBibleData ? emptyLocalBibleData : realLocalBibleData,
      },
    },
    server: {
      host: '127.0.0.1',
      port: 5173,
      strictPort: false,
      fs: {
        allow: [repoRoot],
      },
      proxy: {
        '/api': {
          target: env.VITE_DEV_API_PROXY_TARGET || 'http://127.0.0.1:8787',
          changeOrigin: true,
        },
      },
    },
  };
});
