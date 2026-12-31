import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleGeminiApiRequest } from './api/_lib/geminiApi.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const IS_PROD =
  process.env.NODE_ENV === 'production' ||
  (fs.existsSync(path.resolve(__dirname, 'dist')) &&
    !fs.existsSync(path.resolve(__dirname, 'node_modules', 'vite')));

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.wav': 'audio/wav',
  '.wasm': 'application/wasm',
  '.ico': 'image/x-icon',
};

const serveProdStatic = (res: http.ServerResponse, pathname: string) => {
  const distDir = path.resolve(__dirname, 'dist');
  const cleanPath = decodeURIComponent(pathname.split('?')[0]);
  const candidate = path.normalize(path.join(distDir, cleanPath === '/' ? 'index.html' : cleanPath));

  // Prevent path traversal outside dist/
  if (!candidate.startsWith(distDir)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  let filePath = candidate;
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(distDir, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': contentType });
  fs.createReadStream(filePath).pipe(res);
};

async function startServer() {
  let viteMiddlewares: ((req: http.IncomingMessage, res: http.ServerResponse, next: () => void) => void) | null =
    null;

  if (!IS_PROD) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    viteMiddlewares = vite.middlewares;
  }

  const server = http.createServer((req, res) => {
    const rawUrl = req.url || '/';
    const urlObj = new URL(rawUrl, `http://localhost:${PORT}`);
    const pathname = urlObj.pathname;

    if (pathname.startsWith('/api/gemini/')) {
      void handleGeminiApiRequest(req, res, pathname);
      return;
    }

    if (!IS_PROD && viteMiddlewares) {
      viteMiddlewares(req, res, () => {
        res.statusCode = 404;
        res.end('Not Found');
      });
      return;
    }

    serveProdStatic(res, pathname);
  });

  server.listen(PORT, HOST, () => {
    console.log(`Tiwary Voice Studio server listening on http://${HOST}:${PORT}`);
  });
}

void startServer();
