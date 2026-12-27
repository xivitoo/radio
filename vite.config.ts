import tailwindcss from '@tailwindcss/vite';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

function normalizeBasePath(raw?: string): string {
  if (!raw || raw === '/') return '/';
  let base = raw.startsWith('/') ? raw : `/${raw}`;
  if (!base.endsWith('/')) base = `${base}/`;
  return base;
}

function buildManifestJson(basePath: string): string {
  const manifest = {
    id: basePath,
    name: 'Radio by XivIoT',
    short_name: 'Radio',
    description:
      'Escucha miles de emisoras en directo gratis con Radio by XivIoT, explora el mapa mundial interactivo, envía audio a Google Nest y guarda tus favoritas.',
    start_url: basePath,
    scope: basePath,
    display: 'standalone',
    orientation: 'portrait-primary',
    lang: 'es',
    theme_color: '#f4fbf9',
    background_color: '#0e1514',
    categories: ['music', 'news', 'entertainment'],
    icons: [
      {
        src: `${basePath}pwa-192x192.png`,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `${basePath}pwa-512x512.png`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `${basePath}pwa-maskable-512x512.png`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
  return JSON.stringify(manifest, null, 2);
}

export default defineConfig(() => {
  const basePath = normalizeBasePath(process.env.VITE_BASE_PATH);

  return {
    base: basePath,
    plugins: [
      tailwindcss(),
      {
        name: 'dynamic-manifest-json',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            if (req.url === `${basePath}manifest.json` || req.url === '/manifest.json') {
              res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
              res.end(buildManifestJson(basePath));
              return;
            }
            next();
          });
        },
        generateBundle() {
          this.emitFile({
            type: 'asset',
            fileName: 'manifest.json',
            source: buildManifestJson(basePath),
          });
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." still resolve in production builds.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/hls.js')) {
              return 'hls';
            }
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
