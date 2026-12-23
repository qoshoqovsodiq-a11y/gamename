import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const OFFLINE_TMP_DIR = path.resolve(__dirname, '.offline-build');
const PUBLIC_OUT = path.resolve(__dirname, 'public/Sfera-Kuch-Offline.html');
const DIST_DIR = path.resolve(__dirname, 'dist');
const DIST_OUT = path.resolve(DIST_DIR, 'Sfera-Kuch-Offline.html');
const ICON_SVG_PATH = path.resolve(__dirname, 'public/icon.svg');

const VIRTUAL_PWA_ID = 'virtual:pwa-register';
const RESOLVED_VIRTUAL_PWA_ID = '\0' + VIRTUAL_PWA_ID;

function buildStandaloneHtml(jsCode: string, cssCode: string, iconDataUri: string): string {
  const safeJs = jsCode.replace(/<\/script/gi, '<\\/script');
  const safeCss = cssCode.replace(/<\/style/gi, '<\\/style');
  const iconTag = iconDataUri
    ? `<link rel="icon" type="image/svg+xml" href="${iconDataUri}" />`
    : '';

  return `<!doctype html>
<html lang="uz">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
    <title>Sfera Kuch — Oflayn O'yin</title>
    <meta name="description" content="100% oflayn Sfera Kuch o'yini: internetsiz PC, noutbuk va telefonda ishlaydi." />
    <meta name="theme-color" content="#0E1014" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="Sfera Kuch" />
    ${iconTag}
    <style>${safeCss}</style>
  </head>
  <body class="bg-[#0E1014] text-[#F4F5F7] antialiased selection:bg-[#F5A623]/30" data-state="title">
    <div id="root"></div>
    <script>${safeJs}</script>
  </body>
</html>
`;
}

export default defineConfig({
  publicDir: false,
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  plugins: [
    {
      name: 'stub-pwa-register-offline',
      resolveId(id) {
        if (id === VIRTUAL_PWA_ID) return RESOLVED_VIRTUAL_PWA_ID;
        return null;
      },
      load(id) {
        if (id === RESOLVED_VIRTUAL_PWA_ID) {
          return 'export function registerSW() { return () => Promise.resolve(); }';
        }
        return null;
      },
    },
    react(),
    tailwindcss(),
    {
      name: 'emit-singlefile-offline-html',
      apply: 'build',
      closeBundle(error?: Error) {
        if (error) return;
        if (!fs.existsSync(OFFLINE_TMP_DIR)) return;

        const files = fs.readdirSync(OFFLINE_TMP_DIR);
        const jsFile = files.find((f) => f.endsWith('.js'));
        const cssFiles = files.filter((f) => f.endsWith('.css'));

        if (!jsFile) {
          throw new Error('Offline build did not emit a JS bundle.');
        }

        const jsCode = fs.readFileSync(path.join(OFFLINE_TMP_DIR, jsFile), 'utf8');
        const cssCode = cssFiles
          .map((f) => fs.readFileSync(path.join(OFFLINE_TMP_DIR, f), 'utf8'))
          .join('\n');

        let iconDataUri = '';
        if (fs.existsSync(ICON_SVG_PATH)) {
          const svgRaw = fs.readFileSync(ICON_SVG_PATH, 'utf8');
          iconDataUri = `data:image/svg+xml;base64,${Buffer.from(svgRaw, 'utf8').toString('base64')}`;
        }

        const html = buildStandaloneHtml(jsCode, cssCode, iconDataUri);
        fs.mkdirSync(path.dirname(PUBLIC_OUT), {recursive: true});
        fs.writeFileSync(PUBLIC_OUT, html, 'utf8');

        if (fs.existsSync(DIST_DIR)) {
          fs.writeFileSync(DIST_OUT, html, 'utf8');
        }

        fs.rmSync(OFFLINE_TMP_DIR, {recursive: true, force: true});
      },
    },
  ],
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  build: {
    outDir: OFFLINE_TMP_DIR,
    emptyOutDir: true,
    copyPublicDir: false,
    cssCodeSplit: false,
    assetsInlineLimit: 100_000_000,
    lib: {
      entry: path.resolve(__dirname, 'src/main.tsx'),
      name: 'SferaKuchOffline',
      formats: ['iife'],
      fileName: () => 'bundle.js',
    },
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
});
