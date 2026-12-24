import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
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
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          // Fallback: if static app files were placed flat in the repo root
          // (instead of public/), copy them into dist/ so classic <script>
          // tags, sw.js, manifest.json, styles.css, and icons never 404.
          if (fs.existsSync(distDir)) {
            const rootDir = path.resolve(__dirname);
            for (const entry of fs.readdirSync(rootDir)) {
              if (
                /^(\d{2}-.*\.js|sw\.js|styles\.css|manifest\.json|.*\.(png|webp))$/i.test(entry)
              ) {
                const srcFile = path.join(rootDir, entry);
                const destFile = path.join(distDir, entry);
                if (fs.statSync(srcFile).isFile() && !fs.existsSync(destFile)) {
                  fs.copyFileSync(srcFile, destFile);
                }
              }
            }
          }
        },
      },
    ],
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
