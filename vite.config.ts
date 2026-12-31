import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

const DEFAULT_SITE_URL = 'https://mochichill.vercel.app';

function resolveSiteOrigin(): string {
  const candidates = [
    process.env.VITE_SITE_URL,
    process.env.APP_URL,
    process.env.URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
  ];
  for (const raw of candidates) {
    const val = raw?.trim().replace(/\/+$/, '');
    if (val && /^https?:\/\//i.test(val) && !val.includes('MY_APP_URL')) {
      return val;
    }
  }
  return DEFAULT_SITE_URL;
}

export default defineConfig(() => {
  const siteOrigin = resolveSiteOrigin();
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'seo-host-sync',
        transformIndexHtml(html) {
          return html.split(DEFAULT_SITE_URL).join(siteOrigin);
        },
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          const today = new Date().toISOString().slice(0, 10);
          for (const file of ['robots.txt', 'sitemap.xml']) {
            const fp = path.join(distDir, file);
            if (fs.existsSync(fp)) {
              let content = fs.readFileSync(fp, 'utf8');
              content = content.split(DEFAULT_SITE_URL).join(siteOrigin);
              if (file === 'sitemap.xml') {
                content = content.replace(/<lastmod>[^<]+<\/lastmod>/, `<lastmod>${today}</lastmod>`);
              }
              fs.writeFileSync(fp, content, 'utf8');
            }
          }
        },
      },
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'favicon.png',
          'apple-touch-icon.png',
          'app-icon-clean.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'widget-template.json',
        ],
        manifest: {
          id: '/',
          name: 'MochiChill - Góc Thư Giãn',
          short_name: 'MochiChill',
          description: 'Góc thư giãn bỏ túi với trò chơi giải tỏa căng thẳng, đua xe 3D và phòng Lab 3D Lớp 1–12.',
          theme_color: '#E8F6EF',
          background_color: '#E8F6EF',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
          shortcuts: [
            {
              name: 'Widget Streak trực tiếp',
              short_name: 'Streak Live',
              description: 'Mở Widget chuỗi ngày trực tiếp (điểm danh 1 chạm)',
              url: '/?view=widget',
              icons: [{src: '/pwa-192x192.png', sizes: '192x192'}],
            },
            {
              name: 'Chuỗi ngày Streak',
              short_name: 'Streaks',
              description: 'Mở cài đặt & kết nối widget màn hình chính',
              url: '/?widget=streaks',
              icons: [{src: '/pwa-192x192.png', sizes: '192x192'}],
            },
          ],
          widgets: [
            {
              name: 'MochiChill Streak Live',
              short_name: 'Streak',
              description: 'Theo dõi chuỗi ngày đồng hành MochiChill trực tiếp trên màn hình chính.',
              tag: 'mochichill-streak-live',
              template: '/widget-template.json',
              ms_ac_template: '/widget-template.json',
              data: '/api/widget/adaptive-card',
              type: 'application/json',
              screenshots: [
                {
                  src: '/pwa-512x512.png',
                  sizes: '512x512',
                  label: 'MochiChill Streak Live Widget',
                },
              ],
              icons: [
                {
                  src: '/pwa-192x192.png',
                  sizes: '192x192',
                  type: 'image/png',
                },
              ],
              auth: false,
              update: 3600,
            },
          ],
        } as Record<string, unknown>,
        workbox: {
          navigateFallbackDenylist: [/^\/api\//, /^\/robots\.txt$/, /^\/sitemap\.xml$/],
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs still resolve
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
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      target: 'es2020',
      cssCodeSplit: true,
      assetsInlineLimit: 4096,
      chunkSizeWarningLimit: 700,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('/three/')) return 'vendor-three';
              if (id.includes('lucide-react')) return 'vendor-icons';
              if (id.includes('react-dom') || id.includes('/react/')) return 'vendor-react';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
