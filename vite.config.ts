import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'node:url';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
import {OG_IMAGE_URL, ROUTE_SEO_META, SITE_ORIGIN} from './src/core/config/seoRoutes.ts';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function replaceMetaContent(
  html: string,
  attr: 'name' | 'property',
  key: string,
  content: string
): string {
  const escaped = escapeHtmlAttr(content);
  const re = new RegExp(`(<meta\\s+${attr}="${key}"\\s+content=")([^"]*)("\\s*\\/?>)`, 'i');
  if (re.test(html)) {
    return html.replace(re, `$1${escaped}$3`);
  }
  return html.replace('</head>', `    <meta ${attr}="${key}" content="${escaped}" />\n  </head>`);
}

function applySeoToHtml(
  baseHtml: string,
  title: string,
  description: string,
  url: string,
  noindex = false
): string {
  let out = baseHtml.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlAttr(title)}</title>`);
  out = replaceMetaContent(out, 'name', 'description', description);
  out = replaceMetaContent(out, 'name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');
  out = replaceMetaContent(out, 'property', 'og:title', title);
  out = replaceMetaContent(out, 'property', 'og:description', description);
  out = replaceMetaContent(out, 'property', 'og:url', url);
  out = replaceMetaContent(out, 'property', 'og:image', OG_IMAGE_URL);
  out = replaceMetaContent(out, 'name', 'twitter:title', title);
  out = replaceMetaContent(out, 'name', 'twitter:description', description);
  out = replaceMetaContent(out, 'name', 'twitter:image', OG_IMAGE_URL);
  out = out.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${escapeHtmlAttr(url)}" />`
  );
  const schemaJson = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: title,
    url,
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'All',
    description,
    offers: {'@type': 'Offer', price: '0', priceCurrency: 'PKR'},
  });
  out = out.replace(
    /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
    `<script type="application/ld+json">${schemaJson}</script>`
  );
  return out;
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'og-image.png', 'rates.json'],
        manifest: false,
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2,json}'],
          maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: /\/api\/rates/i,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'api-rates-cache',
                networkTimeoutSeconds: 5,
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /\/rates\.json$/i,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'rates-json-cache',
                networkTimeoutSeconds: 5,
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 6,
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
      // Dev-only middleware: prevent Vite from serving /api/rates.js as raw text/javascript
      // and execute the exact same self-contained official-source handler used in production.
      {
        name: 'api-rates-dev-middleware',
        apply: 'serve',
        configureServer(server): void {
          server.middlewares.use('/api/rates', async (req, res) => {
            try {
              const modPath = path.resolve(rootDir, 'api/rates.js');
              const { default: ratesHandler } = await import(modPath);
              const headersSent: Record<string, string> = {};
              const mockRes = {
                setHeader(key: string, value: string): void {
                  headersSent[key] = String(value);
                  res.setHeader(key, String(value));
                },
                status(code: number) {
                  res.statusCode = code;
                  return {
                    json(obj: unknown): void {
                      if (!headersSent['Content-Type']) {
                        res.setHeader('Content-Type', 'application/json; charset=utf-8');
                      }
                      res.end(JSON.stringify(obj));
                    },
                    send(body: string): void {
                      res.end(body);
                    },
                  };
                },
              };
              await ratesHandler({ method: req.method || 'GET', query: {} }, mockRes);
            } catch (err) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(
                JSON.stringify({
                  error: 'rates_unavailable',
                  message: err instanceof Error ? err.message : String(err),
                })
              );
            }
          });
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // Generates standalone HTML entry points (dist/<slug>/index.html) for every tool route
      // so Google and social previews receive each tool's unique title, Urdu+English description,
      // canonical URL, and JSON-LD while loading the exact same interactive app.
      {
        name: 'generate-route-seo-html',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const indexPath = path.join(distDir, 'index.html');
          if (!fs.existsSync(indexPath)) {
            return;
          }
          const baseHtml = fs.readFileSync(indexPath, 'utf8');
          const homeMeta = ROUTE_SEO_META.home;
          fs.writeFileSync(
            indexPath,
            applySeoToHtml(
              baseHtml,
              homeMeta.title,
              homeMeta.description,
              `${SITE_ORIGIN}/`,
              Boolean(homeMeta.noindex)
            ),
            'utf8'
          );
          const seenPaths = new Set<string>(['/']);
          for (const meta of Object.values(ROUTE_SEO_META)) {
            if (meta.path === '/' || seenPaths.has(meta.path)) {
              continue;
            }
            seenPaths.add(meta.path);
            const slug = meta.path.replace(/^\/+|\/+$/g, '');
            const targetDir = path.join(distDir, slug);
            fs.mkdirSync(targetDir, {recursive: true});
            const url = `${SITE_ORIGIN}${meta.path}`;
            fs.writeFileSync(
              path.join(targetDir, 'index.html'),
              applySeoToHtml(
                baseHtml,
                meta.title,
                meta.description,
                url,
                Boolean(meta.noindex)
              ),
              'utf8'
            );
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: [
        'ais-dev-hxfgev7ssjs3jwdld5vxoh-373934804172.asia-northeast1.run.app',
        'ais-pre-hxfgev7ssjs3jwdld5vxoh-373934804172.asia-northeast1.run.app',
        'localhost',
        '127.0.0.1',
      ],
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
