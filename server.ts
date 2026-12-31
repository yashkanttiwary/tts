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

const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

const serveProdStatic = (res: http.ServerResponse, pathname: string) => {
  const distDir = path.resolve(__dirname, 'dist');
  let cleanPath: string;
  try {
    cleanPath = decodeURIComponent(pathname.split('?')[0]);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS });
    res.end('Bad Request');
    return;
  }

  // Reject null bytes and resolve strictly inside dist/
  if (cleanPath.includes('\0')) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS });
    res.end('Bad Request');
    return;
  }

  const candidate = path.resolve(distDir, '.' + (cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`));
  const distPrefix = distDir.endsWith(path.sep) ? distDir : distDir + path.sep;

  // Prevent path traversal and sibling-prefix bypass outside dist/
  if (candidate !== distDir && !candidate.startsWith(distPrefix)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS });
    res.end('Forbidden');
    return;
  }

  let filePath = candidate === distDir ? path.join(distDir, 'index.html') : candidate;
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(distDir, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const headers: Record<string, string> = {
    'Content-Type': contentType,
    ...SECURITY_HEADERS,
  };
  if (ext === '.html') {
    headers['Content-Security-Policy'] =
      "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob: https://cdn.jsdelivr.net; worker-src 'self' blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; media-src 'self' blob: data:; connect-src 'self' https://cdn.jsdelivr.net https://tessdata.projectnaptha.com https://fonts.googleapis.com https://fonts.gstatic.com;";
    headers['Cache-Control'] = 'no-cache';
  }
  res.writeHead(200, headers);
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
    let urlObj: URL;
    try {
      urlObj = new URL(rawUrl, `http://localhost:${PORT}`);
    } catch {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS });
      res.end('Bad Request');
      return;
    }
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
