import type { IncomingMessage, ServerResponse } from 'node:http';

export type ApiRequest = IncomingMessage & {
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
};

export declare function isServerEnvKeyUsable(): boolean;
export declare function resolveApiKey(req: ApiRequest): string;
export declare function handleGeminiApiRequest(
  req: ApiRequest,
  res: ServerResponse,
  pathname: string
): Promise<void>;
