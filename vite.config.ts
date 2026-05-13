import { defineConfig, type PluginOption } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { promises as fs } from 'node:fs';
import { spawn } from 'node:child_process';

function editorDevApi(): PluginOption {
  return {
    name: 'editor-dev-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__editor/save', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end('Method Not Allowed');
          return;
        }
        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });
        req.on('end', async () => {
          try {
            const target = path.resolve(__dirname, 'src', 'data', 'slides.json');
            await fs.writeFile(target, body, 'utf8');
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true }));
          } catch (e) {
            res.statusCode = 500;
            res.end(String(e));
          }
        });
      });

      server.middlewares.use('/__editor/load', async (_req, res) => {
        try {
          const target = path.resolve(__dirname, 'src', 'data', 'slides.json');
          const content = await fs.readFile(target, 'utf8');
          res.setHeader('Content-Type', 'application/json');
          res.end(content);
        } catch (e) {
          res.statusCode = 500;
          res.end(String(e));
        }
      });

      server.middlewares.use('/__editor/list-images', async (_req, res) => {
        try {
          const dir = path.resolve(__dirname, 'public', 'images');
          const files = await fs.readdir(dir);
          const pngs = files.filter((f) => f.toLowerCase().endsWith('.png'));
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(pngs));
        } catch (e) {
          res.statusCode = 500;
          res.end(String(e));
        }
      });

      server.middlewares.use('/__editor/run-build-puzzles', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end('Method Not Allowed');
          return;
        }
        const proc = spawn('node', ['scripts/build-puzzles.mjs'], {
          cwd: __dirname,
          stdio: 'pipe',
        });
        let out = '';
        proc.stdout.on('data', (d) => (out += d.toString()));
        proc.stderr.on('data', (d) => (out += d.toString()));
        proc.on('close', (code) => {
          res.statusCode = code === 0 ? 200 : 500;
          res.setHeader('Content-Type', 'text/plain');
          res.end(out);
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), editorDevApi()],
  base: './',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0,
  },
});
