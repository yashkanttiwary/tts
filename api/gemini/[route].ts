import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleGeminiApiRequest } from '../_lib/geminiApi.mjs';

type ApiRequest = IncomingMessage & {
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
};

export default async function handler(req: ApiRequest, res: ServerResponse) {
  try {
    const urlPath = new URL(req.url || '/', 'https://localhost').pathname;
    const routeParam = req.query?.route;
    const routeSlug = Array.isArray(routeParam) ? routeParam.join('/') : routeParam || '';
    const pathname = urlPath.startsWith('/api/gemini/') ? urlPath : `/api/gemini/${routeSlug}`;

    await handleGeminiApiRequest(req, res, pathname);
  } catch (err: any) {
    if (!res.writableEnded) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(
        JSON.stringify({
          error: err?.message || 'Serverless function invocation failed.',
          status: 500,
        })
      );
    }
  }
}
