import {
  DiscoveredGoogleModel,
  GenerationConfig,
  GoogleModelOption,
  PitchExpressionLevel,
  PronunciationHint,
} from "../types";

export interface SpeakerSegment {
  speaker: string;
  text: string;
}

export const DEFAULT_TTS_MODEL = "gemini-3.8-flash-tts";
export const DEFAULT_INTELLIGENCE_MODEL = "gemini-3.5-flash-lite";

export const TTS_MODEL_CATALOG: GoogleModelOption[] = [
  {
    id: "gemini-3.8-flash-tts",
    name: "Gemini 3.8 Flash TTS",
    shortLabel: "3.8 Flash TTS",
    category: "tts",
    badge: "Best Quality",
    description:
      "Flagship Google speech model with richer natural expression, multi-speaker screenplay nuance, and vocal control.",
    apiMode: "interactions",
  },
  {
    id: "gemini-3.8-flash-lite-tts",
    name: "Gemini 3.8 Flash-Lite TTS",
    shortLabel: "3.8 Lite TTS",
    category: "tts",
    badge: "Fast & Light",
    description:
      "Low-latency, high-throughput Gemini 3.8 speech engine tuned for long articles, audiobooks, and everyday reading.",
    apiMode: "interactions",
  },
];

export const INTELLIGENCE_MODEL_CATALOG: GoogleModelOption[] = [
  {
    id: "gemini-3.5-flash-lite",
    name: "Gemini 3.5 Flash-Lite",
    shortLabel: "3.5 Flash-Lite",
    category: "intelligence",
    badge: "Recommended Fast",
    description:
      "Ultra-fast low-latency Google model (~2s) for instant speaker casting and everyday image text extraction.",
    apiMode: "interactions",
  },
  {
    id: "gemini-helium",
    name: "Gemini Helium",
    shortLabel: "Gemini Helium",
    category: "intelligence",
    badge: "Deep Reasoning",
    description:
      "Newest Google Flash model with deeper reasoning for dense multi-column image OCR and complex scripts.",
    apiMode: "interactions",
  },
  {
    id: "gemini-4-neon",
    name: "Gemini 4 Neon",
    shortLabel: "Gemini 4 Neon",
    category: "intelligence",
    badge: "Pro Reasoning",
    description:
      "Top reasoning model for complex scripts and dense scans (requires a paid Google Gemini API tier).",
    apiMode: "interactions",
    requiresPaid: true,
  },
  {
    id: "gemini-2.5-flash",
    name: "Gemini 2.5 Flash",
    shortLabel: "2.5 Flash",
    category: "intelligence",
    badge: "Classic",
    description:
      "Legacy Gemini 2.5 Flash routed through the Interactions API.",
    apiMode: "interactions",
  },
];

export const getModelShortLabel = (modelId: string): string => {
  const match =
    TTS_MODEL_CATALOG.find((m) => m.id === modelId) ||
    INTELLIGENCE_MODEL_CATALOG.find((m) => m.id === modelId);
  if (match) return match.shortLabel;
  return modelId.replace(/^models\//, "");
};

export const isValidGeminiKeyFormat = (key: string): boolean => {
  const trimmed = key.trim();
  return /^(?:AIza[0-9A-Za-z_-]{20,}|AQ\.[0-9A-Za-z._=-]{20,})$/.test(trimmed);
};

const throwIfAborted = (signal?: AbortSignal) => {
  if (signal?.aborted) {
    throw new Error("Generation cancelled.");
  }
};

const abortableDelay = (ms: number, signal?: AbortSignal): Promise<void> => {
  if (signal?.aborted) {
    return Promise.reject(new Error("Generation cancelled."));
  }
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new Error("Generation cancelled."));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
};

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== "string") {
        reject(new Error("Failed to read image file."));
        return;
      }
      const commaIdx = result.indexOf(",");
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.readAsDataURL(file);
  });
};

export interface KeyErrorInfo {
  status?: number;
  message?: string;
  retryAfterMs?: number;
  isDailyQuota?: boolean;
  isInvalidKey?: boolean;
}

export interface KeyPoolController {
  getKey: (peek?: boolean, modelId?: string) => string;
  getPoolSize: () => number;
  getKeyLabel?: (key: string) => string;
  reportError?: (key: string, info: KeyErrorInfo, modelId?: string) => void;
  reportSuccess?: (key: string, modelId?: string) => void;
}

export type KeyProvider = string | ((peek?: boolean) => string) | KeyPoolController;

const isKeyPoolController = (val: KeyProvider): val is KeyPoolController => {
  return typeof val === "object" && val !== null && typeof val.getKey === "function";
};

const resolveKey = (
  keyOrProvider: KeyProvider,
  peek: boolean = false,
  modelId?: string
): string => {
  if (isKeyPoolController(keyOrProvider)) {
    return keyOrProvider.getKey(peek, modelId);
  }
  if (typeof keyOrProvider === "function") {
    return keyOrProvider(peek);
  }
  return keyOrProvider || "";
};

export const parseRetryAfterMs = (message?: string): number | undefined => {
  if (!message) return undefined;
  const match =
    message.match(/retry\s+(?:in|after)\s+(\d+(?:\.\d+)?)\s*s/i) ||
    message.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/i);
  if (match && match[1]) {
    const secs = parseFloat(match[1]);
    if (Number.isFinite(secs) && secs >= 0) {
      return Math.ceil(secs * 1000);
    }
  }
  return undefined;
};

export const isDailyQuotaError = (message?: string): boolean => {
  if (!message) return false;
  return (
    /per\s*day/i.test(message) ||
    /perday/i.test(message) ||
    /\bdaily\b/i.test(message) ||
    /\brpd\b/i.test(message) ||
    /generate_requests_per_day/i.test(message) ||
    /free_tier_requests.*limit:\s*(?:0|10|15|20)\b/i.test(message) ||
    /limit:\s*0\b/i.test(message) ||
    /exceeded your current quota.*billing/i.test(message)
  );
};

export const isInvalidKeyError = (status?: number, message?: string): boolean => {
  if (status === 401 || status === 403) return true;
  if (!message) return false;
  return (
    /API_KEY_INVALID/i.test(message) ||
    /API key not valid/i.test(message) ||
    /API key expired/i.test(message) ||
    /UNAUTHENTICATED/i.test(message) ||
    /PERMISSION_DENIED/i.test(message) ||
    /\b401\b/.test(message) ||
    /\b403\b/.test(message)
  );
};

const isModelUnsupportedError = (error: any): boolean => {
  const msg = String(error?.message || "").toLowerCase();
  const status = error?.status;
  return (
    status === 404 ||
    msg.includes("404") ||
    msg.includes("not found") ||
    msg.includes("is not supported") ||
    msg.includes("not_found")
  );
};

async function postApiJson<T>(
  path: string,
  body: unknown,
  apiKey?: string,
  signal?: AbortSignal
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (apiKey && apiKey.trim()) {
    headers["x-gemini-api-key"] = apiKey.trim();
  }

  let response: Response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal,
    });
  } catch (err: any) {
    if (signal?.aborted || err?.name === "AbortError") {
      throw new Error("Generation cancelled.");
    }
    throw err;
  }

  let data: any = null;
  let rawText = "";
  try {
    rawText = await response.text();
    data = rawText ? JSON.parse(rawText) : null;
  } catch {
    // Non-JSON server response
  }

  if (!response.ok) {
    const snippet = !data && rawText ? rawText.replace(/<[^>]+>/g, " ").trim().slice(0, 180) : "";
    const errMsg =
      data?.error ||
      (response.status === 404
        ? `API route ${path} returned 404 (backend API route not deployed on this URL). If deploying on Vercel, redeploy with the /api serverless functions included; in AI Studio, use the Dev preview or Cloud Run.`
        : snippet
        ? `Server error (${response.status}): ${snippet}`
        : `Request failed with status ${response.status}`);
    const err: any = new Error(errMsg);
    err.status = data?.status || response.status;
    throw err;
  }

  return data as T;
}

export const checkServerGeminiStatus = async (): Promise<boolean> => {
  try {
    const res = await fetch("/api/gemini/status");
    const contentType = res.headers.get("content-type") || "";
    if (!res.ok || !contentType.includes("application/json")) return false;
    const data = await res.json();
    return Boolean(data?.serverConfigured);
  } catch {
    return false;
  }
};

export const validateApiKey = async (
  apiKey: string,
  signal?: AbortSignal
): Promise<{ valid: boolean; reason?: string }> => {
  const trimmed = apiKey.trim();
  if (!isValidGeminiKeyFormat(trimmed)) {
    return { valid: false, reason: "Expected a key starting with AIza... or AQ...." };
  }
  try {
    const res = await postApiJson<{ valid: boolean; reason?: string }>(
      "/api/gemini/verify-key",
      { apiKey: trimmed },
      undefined,
      signal
    );
    return res;
  } catch (err: any) {
    if (signal?.aborted || err?.message === "Generation cancelled.") {
      return { valid: false, reason: "Cancelled" };
    }
    return { valid: false, reason: err?.message || "Could not verify key" };
  }
};

export const listAvailableGoogleModels = async (
  apiKey: string,
  signal?: AbortSignal
): Promise<DiscoveredGoogleModel[]> => {
  throwIfAborted(signal);
  const res = await postApiJson<{ models: DiscoveredGoogleModel[] }>(
    "/api/gemini/models",
    {},
    apiKey,
    signal
  );
  return res.models || [];
};

export const detectSpeakers = async (
  text: string,
  apiKey: string,
  signal?: AbortSignal,
  modelName: string = DEFAULT_INTELLIGENCE_MODEL
): Promise<SpeakerSegment[]> => {
  throwIfAborted(signal);
  const targetModel = (modelName || DEFAULT_INTELLIGENCE_MODEL).trim();

  try {
    const res = await postApiJson<{ segments: SpeakerSegment[] }>(
      "/api/gemini/detect-speakers",
      { text, model: targetModel },
      apiKey,
      signal
    );
    return res.segments || [];
  } catch (err: any) {
    if (isModelUnsupportedError(err) && targetModel !== DEFAULT_INTELLIGENCE_MODEL) {
      const fallbackRes = await postApiJson<{ segments: SpeakerSegment[] }>(
        "/api/gemini/detect-speakers",
        { text, model: DEFAULT_INTELLIGENCE_MODEL },
        apiKey,
        signal
      );
      return fallbackRes.segments || [];
    }
    throw err;
  }
};

export type EmotionIntensity = "subtle" | "balanced" | "expressive";

export interface DirectEmotionsParams {
  text: string;
  characterStyle?: string;
  characterLabel?: string;
  voiceName?: string;
  voiceStyle?: string;
  language?: string;
  intensity?: EmotionIntensity;
  model?: string;
}

export interface DirectEmotionsResult {
  directedScript: string;
  characterRead: string;
  tagCount: number;
  modelUsed?: string;
}

export const directScriptEmotions = async (
  params: DirectEmotionsParams,
  keyOrProvider: KeyProvider,
  signal?: AbortSignal
): Promise<DirectEmotionsResult> => {
  throwIfAborted(signal);
  const pool = isKeyPoolController(keyOrProvider) ? keyOrProvider : null;
  const poolSize = pool ? Math.max(1, pool.getPoolSize()) : 1;
  const primaryModel = (params.model || DEFAULT_INTELLIGENCE_MODEL).trim();
  const fallbackChain = Array.from(new Set([primaryModel, DEFAULT_INTELLIGENCE_MODEL]));

  let modelIndex = 0;
  let lastError: any;
  const maxAttempts = Math.max(poolSize * fallbackChain.length, 2);

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    throwIfAborted(signal);
    const activeModel = fallbackChain[modelIndex] || DEFAULT_INTELLIGENCE_MODEL;
    const key = resolveKey(keyOrProvider, false, activeModel);

    try {
      const res = await postApiJson<DirectEmotionsResult>(
        "/api/gemini/direct-emotions",
        {
          text: params.text,
          characterStyle: params.characterStyle || "",
          characterLabel: params.characterLabel || "",
          voiceName: params.voiceName || "",
          voiceStyle: params.voiceStyle || "",
          language: params.language || "hinglish",
          intensity: params.intensity || "balanced",
          model: activeModel,
        },
        key,
        signal
      );
      pool?.reportSuccess?.(key, activeModel);
      return res;
    } catch (err: any) {
      if (signal?.aborted || err?.message === "Generation cancelled.") {
        throw new Error("Generation cancelled.");
      }
      lastError = err;
      const msg = String(err?.message || "");
      const status = err?.status;

      if (isModelUnsupportedError(err) && modelIndex < fallbackChain.length - 1) {
        modelIndex++;
        continue;
      }

      const invalidKey = isInvalidKeyError(status, msg);
      const rateLimited =
        status === 429 || status === 503 || msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED");

      if ((invalidKey || rateLimited) && key) {
        pool?.reportError?.(
          key,
          {
            status,
            message: msg,
            retryAfterMs: parseRetryAfterMs(msg),
            isDailyQuota: isDailyQuotaError(msg),
            isInvalidKey: invalidKey,
          },
          activeModel
        );

        if (pool && poolSize > 1) {
          const nextKey = resolveKey(keyOrProvider, true, activeModel);
          if (nextKey && nextKey !== key) {
            continue;
          }
        }
        if (modelIndex < fallbackChain.length - 1) {
          modelIndex++;
          continue;
        }
      }

      throw err;
    }
  }

  throw new Error(lastError?.message || "Failed to insert emotion tags.");
};

export type ScriptOptimizeTagMode = "six-tag" | "flexible";
export type ScriptNumberLanguage = "english" | "natural";

export interface ScriptOptimizationParams {
  text: string;
  tagMode?: ScriptOptimizeTagMode;
  useIpa?: boolean;
  numberLanguage?: ScriptNumberLanguage;
  characterLabel?: string;
  characterStyle?: string;
  model?: string;
}

export interface PronunciationAuditItem extends PronunciationHint {
  original: string;
  rendered: string;
  intendedReading: string;
  reason: string;
  confidence: string;
}

export interface DeliveryTagAuditItem {
  tag: string;
  reason: string;
}

export interface SourceFidelityAuditItem {
  check: string;
  status: string;
  note: string;
}

export interface SixTagValidation {
  passed: boolean;
  total: number;
  bodyCount: number;
  endingCount: number;
  suffixExact: boolean;
  nothingAfterEnding: boolean;
  bodyTags: string[];
  allTags: string[];
  issues: string[];
}

export interface ScriptOptimizationResult {
  voOriginal: string;
  voTtsFinal: string;
  tagMode: ScriptOptimizeTagMode;
  ipaStatus: string;
  pronunciationMap: PronunciationAuditItem[];
  deliveryTagAudit: DeliveryTagAuditItem[];
  sourceFidelityAudit: SourceFidelityAuditItem[];
  sixTagValidation: SixTagValidation;
  audioReadiness: string;
  scriptStatus: string;
  summary: string;
  modelUsed?: string;
}

export const optimizeScriptText = async (
  params: ScriptOptimizationParams,
  keyOrProvider: KeyProvider,
  signal?: AbortSignal
): Promise<ScriptOptimizationResult> => {
  throwIfAborted(signal);
  const pool = isKeyPoolController(keyOrProvider) ? keyOrProvider : null;
  const poolSize = pool ? Math.max(1, pool.getPoolSize()) : 1;
  const primaryModel = (params.model || DEFAULT_INTELLIGENCE_MODEL).trim();
  const fallbackChain = Array.from(new Set([primaryModel, DEFAULT_INTELLIGENCE_MODEL]));

  let modelIndex = 0;
  let lastError: any;
  const maxAttempts = Math.max(poolSize * fallbackChain.length, 2);

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    throwIfAborted(signal);
    const activeModel = fallbackChain[modelIndex] || DEFAULT_INTELLIGENCE_MODEL;
    const key = resolveKey(keyOrProvider, false, activeModel);

    try {
      const res = await postApiJson<ScriptOptimizationResult>(
        "/api/gemini/optimize-script",
        {
          text: params.text,
          tagMode: params.tagMode || "six-tag",
          useIpa: params.useIpa !== false,
          numberLanguage: params.numberLanguage || "english",
          characterLabel: params.characterLabel || "",
          characterStyle: params.characterStyle || "",
          model: activeModel,
        },
        key,
        signal
      );
      pool?.reportSuccess?.(key, activeModel);
      return res;
    } catch (err: any) {
      if (signal?.aborted || err?.message === "Generation cancelled.") {
        throw new Error("Generation cancelled.");
      }
      lastError = err;
      const msg = String(err?.message || "");
      const status = err?.status;

      if (isModelUnsupportedError(err) && modelIndex < fallbackChain.length - 1) {
        modelIndex++;
        continue;
      }

      const invalidKey = isInvalidKeyError(status, msg);
      const rateLimited =
        status === 429 || status === 503 || msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED");

      if ((invalidKey || rateLimited) && key) {
        pool?.reportError?.(
          key,
          {
            status,
            message: msg,
            retryAfterMs: parseRetryAfterMs(msg),
            isDailyQuota: isDailyQuotaError(msg),
            isInvalidKey: invalidKey,
          },
          activeModel
        );

        if (pool && poolSize > 1) {
          const nextKey = resolveKey(keyOrProvider, true, activeModel);
          if (nextKey && nextKey !== key) {
            continue;
          }
        }
        if (modelIndex < fallbackChain.length - 1) {
          modelIndex++;
          continue;
        }
      }

      throw err;
    }
  }

  throw new Error(lastError?.message || "Failed to optimize script.");
};

export const extractTextFromImage = async (
  file: File,
  apiKeyOrProvider: string | ((peek?: boolean) => string),
  signal?: AbortSignal,
  modelName: string = DEFAULT_INTELLIGENCE_MODEL
): Promise<string> => {
  throwIfAborted(signal);
  const base64Data = await fileToBase64(file);
  throwIfAborted(signal);

  const key = resolveKey(apiKeyOrProvider, false);
  const targetModel = (modelName || DEFAULT_INTELLIGENCE_MODEL).trim();
  const mimeType = file.type || "image/png";

  try {
    const res = await postApiJson<{ text: string }>(
      "/api/gemini/ocr",
      { base64Data, mimeType, model: targetModel },
      key,
      signal
    );
    return res.text;
  } catch (err: any) {
    if (isModelUnsupportedError(err) && targetModel !== DEFAULT_INTELLIGENCE_MODEL) {
      const fallbackRes = await postApiJson<{ text: string }>(
        "/api/gemini/ocr",
        { base64Data, mimeType, model: DEFAULT_INTELLIGENCE_MODEL },
        key,
        signal
      );
      return fallbackRes.text;
    }
    throw err;
  }
};

const DEFAULT_STYLE =
  "Great storyteller, perfect YouTuber delivering the narratives as they land most effectively with sometimes high-pitched, low-pitched modulations, as for perfect timings";

const getBcp47Language = (language: string): string => {
  if (language === "hi") return "hi-IN";
  if (language === "hinglish") return "hi-IN";
  return "en-US";
};

export const generateSpeechFromText = async (
  config: GenerationConfig,
  apiKeyOrProvider: KeyProvider,
  onStatusUpdate?: (msg: string) => void,
  signal?: AbortSignal,
  onModelUsed?: (modelId: string) => void
): Promise<string> => {
  throwIfAborted(signal);

  const pool = isKeyPoolController(apiKeyOrProvider) ? apiKeyOrProvider : null;
  const poolSize = pool ? Math.max(1, pool.getPoolSize()) : 1;
  const getLabel = (k: string) => (pool?.getKeyLabel ? pool.getKeyLabel(k) : "Key");

  const rawPrimary = (config.model || DEFAULT_TTS_MODEL).trim();
  const primaryModel =
    rawPrimary === "gemini-3.1-flash-tts-preview" ? DEFAULT_TTS_MODEL : rawPrimary;
  const fallbackChain = config.allowFallback
    ? Array.from(new Set([primaryModel, "gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts"]))
    : [primaryModel];

  const rawStyle =
    config.instruction && config.instruction.trim().length > 0
      ? config.instruction.trim()
      : DEFAULT_STYLE;

  let styleInstruction = rawStyle;
  if (config.language === "hi") {
    styleInstruction = `Speak naturally in Hindi with an authentic native Hindi accent. ${rawStyle}`;
  } else if (config.language === "hinglish") {
    styleInstruction = `Speak in conversational Hinglish (a natural urban Indian blend of Hindi and English) with authentic Hindi pronunciation and natural Indian English inflection. ${rawStyle}`;
  }

  // Send ONLY the literal text to be spoken aloud. Style & language belong strictly in speech_metadata / speech_config.
  const spokenText = config.text.trim();

  let lastError: any;
  const MAX_RETRIES = 5;
  const MAX_FULL_POOL_WAITS = 3;
  let transientAttempts = 0;
  let fullPoolWaits = 0;
  let modelIndex = 0;
  let currentKey = "";
  const triedHardFailByModel = new Map<string, Set<string>>();
  const invalidKeys = new Set<string>();
  const getHardFailSet = (modelId: string) => {
    let set = triedHardFailByModel.get(modelId);
    if (!set) {
      set = new Set<string>();
      triedHardFailByModel.set(modelId, set);
    }
    return set;
  };
  let poolSwitchesThisModel = 0;

  while (true) {
    throwIfAborted(signal);
    const activeModel = fallbackChain[modelIndex] || primaryModel;

    try {
      currentKey = resolveKey(apiKeyOrProvider, false, activeModel);

      const result = await postApiJson<{ audioBase64: string; modelUsed: string }>(
        "/api/gemini/tts",
        {
          model: activeModel,
          text: spokenText,
          styleInstruction,
          language: getBcp47Language(config.language),
          voice: config.voice,
          pitchExpression: (config.pitchExpression || "expressive") as PitchExpressionLevel,
          pronunciationHints: config.pronunciationHints || [],
        },
        currentKey,
        signal
      );

      pool?.reportSuccess?.(currentKey, activeModel);
      onModelUsed?.(result.modelUsed || activeModel);
      return result.audioBase64;
    } catch (error: any) {
      if (signal?.aborted || error?.message === "Generation cancelled.") {
        throw new Error("Generation cancelled.");
      }

      lastError = error;
      const errMsg = String(error?.message || "");
      const errStatus = error?.status;

      if (isModelUnsupportedError(error) && modelIndex < fallbackChain.length - 1) {
        const nextModel = fallbackChain[modelIndex + 1];
        modelIndex++;
        poolSwitchesThisModel = 0;
        fullPoolWaits = 0;
        onStatusUpdate?.(`${activeModel} unavailable — switching to ${nextModel}...`);
        continue;
      }

      const invalidKey = isInvalidKeyError(errStatus, errMsg);
      if (invalidKey) {
        invalidKeys.add(currentKey);
        pool?.reportError?.(currentKey, {
          status: errStatus,
          message: errMsg,
          isInvalidKey: true,
        }, activeModel);

        if (pool && poolSize > 1 && invalidKeys.size < poolSize) {
          const nextKey = resolveKey(apiKeyOrProvider, true, activeModel);
          if (nextKey && nextKey !== currentKey && !invalidKeys.has(nextKey)) {
            onStatusUpdate?.(
              `${getLabel(currentKey)} rejected (${errStatus || "auth"}) — switching to ${getLabel(nextKey)}...`
            );
            await abortableDelay(150, signal);
            continue;
          }
        }
        break;
      }

      const isRateLimit =
        errStatus === 429 ||
        errStatus === 503 ||
        errMsg.includes("429") ||
        errMsg.includes("RESOURCE_EXHAUSTED");

      if (isRateLimit) {
        const retryAfterMs = parseRetryAfterMs(errMsg);
        const dailyQuota = isDailyQuotaError(errMsg);
        const hardFailSet = getHardFailSet(activeModel);

        if (dailyQuota && currentKey) {
          hardFailSet.add(currentKey);
        }

        pool?.reportError?.(
          currentKey,
          {
            status: errStatus,
            message: errMsg,
            retryAfterMs,
            isDailyQuota: dailyQuota,
          },
          activeModel
        );

        // Immediately check if another key in the pool is available right now
        const maxSwitches = Math.max(poolSize * 2, 6);
        if (pool && poolSize > 1 && poolSwitchesThisModel < maxSwitches) {
          const nextKey = resolveKey(apiKeyOrProvider, true, activeModel);
          if (nextKey && nextKey !== currentKey && !hardFailSet.has(nextKey) && !invalidKeys.has(nextKey)) {
            poolSwitchesThisModel++;
            const reasonText = dailyQuota ? "quota reached" : errStatus === 503 ? "busy" : "rate limit hit";
            onStatusUpdate?.(
              `${getLabel(currentKey)} ${reasonText} — switching to ${getLabel(nextKey)}...`
            );
            await abortableDelay(150, signal);
            continue;
          }
        }

        // Check if every key in the pool has hit a daily/hard quota on this model
        const hardBlockedCount = new Set([...hardFailSet, ...invalidKeys]).size;
        if (hardBlockedCount >= poolSize) {
          if (modelIndex < fallbackChain.length - 1) {
            const nextModel = fallbackChain[modelIndex + 1];
            modelIndex++;
            poolSwitchesThisModel = 0;
            fullPoolWaits = 0;
            onStatusUpdate?.(
              `All ${poolSize} keys exhausted on ${activeModel} — switching to ${nextModel}...`
            );
            await abortableDelay(200, signal);
            continue;
          }

          if (invalidKeys.size >= poolSize) {
            throw new Error(
              `All ${poolSize} API keys were rejected by Google (401/403). Check your keys in Connect API.`
            );
          }

          const keyPhrase = poolSize > 1 ? `All ${poolSize} API keys` : "Your API key";
          throw new Error(
            `${keyPhrase} reached the daily quota on ${activeModel}. Keys created in the same Google Cloud project share one quota — add a key from a different project, switch TTS models, or wait for reset.`
          );
        }

        // All keys are temporarily rate-limited (RPM); wait briefly then retry
        fullPoolWaits++;
        if (fullPoolWaits > MAX_FULL_POOL_WAITS) {
          if (modelIndex < fallbackChain.length - 1) {
            const nextModel = fallbackChain[modelIndex + 1];
            modelIndex++;
            poolSwitchesThisModel = 0;
            fullPoolWaits = 0;
            onStatusUpdate?.(
              `${activeModel} rate-limited across pool — switching to ${nextModel}...`
            );
            continue;
          }
          const keyPhrase = poolSize > 1 ? `all ${poolSize} API keys` : "your API key";
          throw new Error(
            `Rate limit reached across ${keyPhrase}. Wait a minute, lower RPM in Settings, or add keys from another Google Cloud project.`
          );
        }

        const baseWaitTime = retryAfterMs ?? 12000;
        const safetyPadding = 2500;
        const jitter = Math.random() * 1000;
        let totalWaitTime = Math.min(120000, Math.ceil(baseWaitTime + safetyPadding + jitter));
        if (fullPoolWaits > 1) {
          totalWaitTime = Math.min(120000, totalWaitTime * 1.5);
        }

        const totalSeconds = Math.ceil(totalWaitTime / 1000);
        let switchedKey = false;

        for (let i = totalSeconds; i > 0; i--) {
          throwIfAborted(signal);

          const freshKey = resolveKey(apiKeyOrProvider, true, activeModel);
          if (
            freshKey &&
            freshKey !== currentKey &&
            !hardFailSet.has(freshKey) &&
            !invalidKeys.has(freshKey)
          ) {
            onStatusUpdate?.(`Skipping wait — switching to ${getLabel(freshKey)}...`);
            await abortableDelay(200, signal);
            switchedKey = true;
            break;
          }

          const extraContext =
            fullPoolWaits > 1 ? ` (Retry ${fullPoolWaits}/${MAX_FULL_POOL_WAITS})` : "";
          onStatusUpdate?.(
            `All ${poolSize > 1 ? poolSize + " keys" : "key"} cooling down on ${activeModel}: ${i}s${extraContext}...${poolSize > 1 ? " (Click 'Skip Key' to bypass)" : ""}`
          );
          await abortableDelay(1000, signal);
        }

        if (switchedKey) {
          continue;
        }

        onStatusUpdate?.("Retrying with next ready key...");
        await abortableDelay(400, signal);
        continue;
      }

      transientAttempts++;
      console.warn(`TTS generation attempt ${transientAttempts} (${activeModel}) failed:`, error);

      if (
        errStatus === 400 ||
        errStatus === 404 ||
        errStatus === 422 ||
        errMsg.includes("400") ||
        errMsg.includes("404") ||
        errMsg.includes("Model returned text instead of audio")
      ) {
        break;
      }

      const maxRetriesForErr = errStatus === 500 ? 2 : MAX_RETRIES;
      if (transientAttempts < maxRetriesForErr) {
        const backoff = 1000 * Math.pow(2, transientAttempts);
        onStatusUpdate?.(`Connection glitch. Retrying in ${backoff / 1000}s...`);
        await abortableDelay(backoff, signal);
      } else {
        break;
      }
    }
  }

  throw new Error(
    lastError?.message || "Failed to generate speech. Please check your API Key and model selection."
  );
};
