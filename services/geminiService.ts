import { DiscoveredGoogleModel, GenerationConfig, GoogleModelOption } from "../types";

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

const resolveKey = (
  keyOrProvider: string | ((peek?: boolean) => string),
  peek: boolean = false
): string => {
  if (typeof keyOrProvider === "function") {
    return keyOrProvider(peek);
  }
  return keyOrProvider || "";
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
  apiKeyOrProvider: string | ((peek?: boolean) => string),
  onStatusUpdate?: (msg: string) => void,
  signal?: AbortSignal,
  onModelUsed?: (modelId: string) => void
): Promise<string> => {
  throwIfAborted(signal);

  let currentKey = resolveKey(apiKeyOrProvider, false);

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
  const MAX_RATE_LIMIT_RETRIES = 6;
  let attempt = 0;
  let consecutiveRateLimitHits = 0;
  let modelIndex = 0;

  while (true) {
    throwIfAborted(signal);
    const activeModel = fallbackChain[modelIndex] || primaryModel;

    try {
      currentKey = resolveKey(apiKeyOrProvider, false);
      attempt++;

      const result = await postApiJson<{ audioBase64: string; modelUsed: string }>(
        "/api/gemini/tts",
        {
          model: activeModel,
          text: spokenText,
          styleInstruction,
          language: getBcp47Language(config.language),
          voice: config.voice,
        },
        currentKey,
        signal
      );

      consecutiveRateLimitHits = 0;
      onModelUsed?.(result.modelUsed || activeModel);
      return result.audioBase64;
    } catch (error: any) {
      if (signal?.aborted || error?.message === "Generation cancelled.") {
        throw new Error("Generation cancelled.");
      }

      lastError = error;

      if (isModelUnsupportedError(error) && modelIndex < fallbackChain.length - 1) {
        const nextModel = fallbackChain[modelIndex + 1];
        modelIndex++;
        onStatusUpdate?.(`${activeModel} unavailable — switching to ${nextModel}...`);
        continue;
      }

      const isRateLimit =
        error?.status === 429 ||
        error?.status === 503 ||
        (typeof error?.message === "string" &&
          (error.message.includes("429") || error.message.includes("RESOURCE_EXHAUSTED")));

      if (isRateLimit) {
        consecutiveRateLimitHits++;

        if (consecutiveRateLimitHits > MAX_RATE_LIMIT_RETRIES) {
          throw new Error(
            "Rate limit or daily quota reached across your API keys. Wait a few minutes, add another key in Connect API, or lower RPM in Settings."
          );
        }

        const waitTimeMatch = error?.message?.match(/retry in (\d+(\.\d+)?)s/);
        let baseWaitTime = 10000;
        if (waitTimeMatch && waitTimeMatch[1]) {
          baseWaitTime = parseFloat(waitTimeMatch[1]) * 1000;
        }

        const safetyPadding = 4000;
        const percentagePadding = baseWaitTime * 0.1;
        const jitter = Math.random() * 1500;

        let totalWaitTime = Math.min(
          120000,
          Math.ceil(baseWaitTime + safetyPadding + percentagePadding + jitter)
        );
        if (consecutiveRateLimitHits > 1) {
          totalWaitTime = Math.min(120000, totalWaitTime * 2);
        }

        const totalSeconds = Math.ceil(totalWaitTime / 1000);
        let switchedKey = false;

        for (let i = totalSeconds; i > 0; i--) {
          throwIfAborted(signal);

          if (typeof apiKeyOrProvider === "function") {
            const freshKey = resolveKey(apiKeyOrProvider, true);
            if (freshKey && freshKey !== currentKey) {
              onStatusUpdate?.("Skipping wait... switching to fresh API Key!");
              await abortableDelay(400, signal);
              switchedKey = true;
              break;
            }
          }

          const extraContext =
            consecutiveRateLimitHits > 1
              ? ` (Retry ${consecutiveRateLimitHits}/${MAX_RATE_LIMIT_RETRIES})`
              : "";
          onStatusUpdate?.(
            `Rate limit hit on ${activeModel}. Cooling down: ${i}s${extraContext}... (Click 'Skip Key' to bypass)`
          );
          await abortableDelay(1000, signal);
        }

        if (switchedKey) {
          continue;
        }

        onStatusUpdate?.("Verifying server availability...");
        await abortableDelay(600, signal);
        continue;
      }

      console.warn(`TTS generation attempt ${attempt} (${activeModel}) failed:`, error);

      if (
        error?.status === 400 ||
        error?.status === 401 ||
        error?.status === 403 ||
        error?.status === 404 ||
        error?.status === 422 ||
        (typeof error?.message === "string" &&
          (error.message.includes("400") ||
            error.message.includes("401") ||
            error.message.includes("403") ||
            error.message.includes("404") ||
            error.message.includes("Model returned text instead of audio")))
      ) {
        break;
      }

      const maxRetriesForErr = error?.status === 500 ? 2 : MAX_RETRIES;
      if (attempt < maxRetriesForErr) {
        const backoff = 1000 * Math.pow(2, attempt);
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
