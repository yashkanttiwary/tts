import type { ServerResponse } from 'node:http';
import { handleGeminiApiRequest, type ApiRequest } from '../../lib/geminiApi.ts';

export default async function handler(req: ApiRequest, res: ServerResponse) {
  const urlPath = (req.url || '').split('?')[0];
  const routeParam = req.query?.route;
  const routeSlug = Array.isArray(routeParam) ? routeParam.join('/') : routeParam || '';
  const pathname = urlPath.startsWith('/api/gemini/') ? urlPath : `/api/gemini/${routeSlug}`;

  await handleGeminiApiRequest(req, res, pathname);
}
