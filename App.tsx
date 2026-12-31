import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  Play,
  Loader2,
  AlertCircle,
  Wand2,
  RefreshCcw,
  Sun,
  Moon,
  Key,
  Check,
  Download,
  Volume2,
  StopCircle,
  Clock,
  Pause,
  Save,
  Layers,
  Zap,
  FastForward,
  Settings,
  Users,
  FileText,
  Trash2,
  RotateCcw,
  History,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Gauge,
  Sparkles,
  Cpu,
} from 'lucide-react';
import { VoiceOption, PresetOption, TTSStatus, ScriptHistoryItem, SegmentSummary } from './types';
import {
  generateSpeechFromText,
  detectSpeakers,
  SpeakerSegment,
  DEFAULT_TTS_MODEL,
  DEFAULT_INTELLIGENCE_MODEL,
  getModelShortLabel,
  checkServerGeminiStatus,
} from './services/geminiService';
import VoiceSelector from './components/VoiceSelector';
import StylePresets from './components/StylePresets';
import LanguageSelector from './components/LanguageSelector';
import ApiKeyModal from './components/ApiKeyModal';
import SettingsModal from './components/SettingsModal';
import DocumentScannerModal from './components/DocumentScannerModal';
import HistoryModal from './components/HistoryModal';
import HelpModal from './components/HelpModal';
import ModelModal from './components/ModelModal';
import AudioVisualizer from './components/AudioVisualizer';
import { WORKER_CODE } from './workers/workerBlob';
import { createSilentWavUrl, createWavBlobFromChunks, pcmToWav } from './utils/audioUtils';

const MAX_CHARS = 500000;
const CHUNK_SIZE = 3000;
const RATE_WINDOW_MS = 60000;

const STORAGE_KEYS = {
  API_KEYS: 'gemini_api_keys',
  API_KEYS_SESSION: 'gemini_api_keys_session',
  REMEMBER_KEYS: 'gemini_voice_studio_remember_keys',
  DRAFT: 'gemini_voice_studio_draft',
  INSTRUCTION: 'gemini_voice_studio_instruction',
  VOICE: 'gemini_voice_studio_voice',
  LANGUAGE: 'gemini_voice_studio_language',
  RPM: 'gemini_voice_studio_rpm',
  DARK: 'gemini_voice_studio_dark',
  LIVE_PREVIEW: 'gemini_voice_studio_live_preview',
  PLAYBACK_RATE: 'gemini_voice_studio_playback_rate',
  HISTORY: 'gemini_voice_studio_history',
  TTS_MODEL: 'gemini_voice_studio_tts_model',
  INTELLIGENCE_MODEL: 'gemini_voice_studio_intel_model',
  ALLOW_MODEL_FALLBACK: 'gemini_voice_studio_model_fallback',
};

const VOICES: VoiceOption[] = [
  { name: 'Puck', gender: 'Male', style: 'Upbeat & Playful', description: 'Great for storytelling and lively content.' },
  { name: 'Kore', gender: 'Female', style: 'Firm & Clear', description: 'Excellent for educational and instructional content.' },
  { name: 'Charon', gender: 'Male', style: 'Deep & Authoritative', description: 'Perfect for news, announcements, and serious topics.' },
  { name: 'Fenrir', gender: 'Male', style: 'Fast & Energetic', description: 'Ideal for gaming, hype, and high-energy narration.' },
  { name: 'Zephyr', gender: 'Neutral', style: 'Warm & Breezy', description: 'Good for podcasts, blogs, and casual conversation.' },
];

const PRESETS: PresetOption[] = [
  {
    label: 'YouTuber (Default)',
    prompt:
      'Great storyteller, perfect YouTuber delivering the narratives as they land most effectively with sometimes high-pitched, low-pitched modulations, as for perfect timings',
  },
  {
    label: 'Tech Reviewer',
    prompt:
      'Smart, relatable tech reviewer giving honest buying advice—crisp, engaging, and conversational. Speaks with natural curiosity and clarity, shifting smoothly from helpful tips to a warm, confident recommendation at the end without sounding overly salesy.',
  },
  { label: 'Storyteller', prompt: 'Read this slowly and dramatically, emphasizing the emotions:' },
  { label: 'News Anchor', prompt: 'Read this in a professional, neutral, and fast-paced broadcast tone:' },
  { label: 'Excited', prompt: 'Say this with extreme excitement and high energy, almost shouting with joy:' },
  { label: 'Whisper', prompt: 'Whisper this very quietly, intimately, and secretively:' },
];

const DEFAULT_TEXT =
  'Welcome to Gemini Voice Studio. Type, paste, or import a document to turn any script into natural speech.\n\nChoose English, Hindi, or Hinglish from the language panel, preview each voice, or turn on Multi-Speaker Casting for dialogue.';

const DIALOGUE_SAMPLE =
  'Narrator: Late evening at the studio, the rain tapped steadily against the glass.\nMaya: Did you finish converting the whole chapter?\nRohan: Almost! I split the long script into segments and assigned a different voice to each of us.\nMaya: Nice—let us listen to the full track in the background.';

const SPEED_OPTIONS = [0.75, 1.0, 1.25, 1.5, 2.0];

const loadInitialKeys = (): { keys: string[]; remembered: boolean } => {
  try {
    const rememberPref = localStorage.getItem(STORAGE_KEYS.REMEMBER_KEYS);
    const remembered = rememberPref !== 'false';
    const raw = remembered
      ? localStorage.getItem(STORAGE_KEYS.API_KEYS)
      : sessionStorage.getItem(STORAGE_KEYS.API_KEYS_SESSION);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return { keys: parsed.filter((k) => typeof k === 'string' && k.trim().length > 0), remembered };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { keys: [], remembered: true };
};

export default function App() {
  const initialKeysInfo = useMemo(() => loadInitialKeys(), []);

  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.DARK);
      if (saved !== null) return saved === 'true';
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  // API Key State
  const [apiKeys, setApiKeys] = useState<string[]>(initialKeysInfo.keys);
  const [rememberKeys, setRememberKeys] = useState<boolean>(initialKeysInfo.remembered);
  const [hasServerKey, setHasServerKey] = useState<boolean>(false);
  const apiKeysRef = useRef<string[]>(initialKeysInfo.keys);
  const [isApiModalOpen, setIsApiModalOpen] = useState(false);
  const [isDocumentScannerOpen, setIsDocumentScannerOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isModelsOpen, setIsModelsOpen] = useState(false);

  // Google AI Model State (persisted, defaulting to latest Google Suite models)
  const [ttsModel, setTtsModel] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.TTS_MODEL);
      if (!saved || saved === 'gemini-3.1-flash-tts-preview') return DEFAULT_TTS_MODEL;
      return saved;
    } catch {
      return DEFAULT_TTS_MODEL;
    }
  });
  const [intelligenceModel, setIntelligenceModel] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.INTELLIGENCE_MODEL) || DEFAULT_INTELLIGENCE_MODEL;
    } catch {
      return DEFAULT_INTELLIGENCE_MODEL;
    }
  });
  const [allowModelFallback, setAllowModelFallback] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ALLOW_MODEL_FALLBACK);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  // Settings State
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [rpmLimit, setRpmLimit] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(STORAGE_KEYS.RPM));
      if (!isNaN(saved) && saved >= 5 && saved <= 100) return saved;
    } catch {
      // ignore
    }
    return 9;
  });

  // Rate Limiting History Ref
  const requestHistoryRef = useRef<Record<string, number[]>>({});

  // Active Key Tracking
  const [activeKeyIndex, setActiveKeyIndex] = useState<number | null>(null);
  const activeKeyRef = useRef<string | null>(null);

  // Content State (restored from localStorage)
  const [text, setText] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.DRAFT);
      return saved !== null ? saved : DEFAULT_TEXT;
    } catch {
      return DEFAULT_TEXT;
    }
  });

  const [undoDraft, setUndoDraft] = useState<string | null>(null);

  const [instruction, setInstruction] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.INSTRUCTION) || '';
    } catch {
      return '';
    }
  });

  const [selectedVoice, setSelectedVoice] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.VOICE);
      if (saved && VOICES.some((v) => v.name === saved)) return saved;
    } catch {
      // ignore
    }
    return 'Puck';
  });

  const [selectedLanguage, setSelectedLanguage] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LANGUAGE);
      if (saved && ['en', 'hi', 'hinglish'].includes(saved)) return saved;
    } catch {
      // ignore
    }
    return 'en';
  });

  const [isMultiSpeaker, setIsMultiSpeaker] = useState(false);
  const [detectedSpeakers, setDetectedSpeakers] = useState<SpeakerSegment[]>([]);
  const [speakerVoiceMap, setSpeakerVoiceMap] = useState<Record<string, string>>({});
  const [speakersStaleNotice, setSpeakersStaleNotice] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);

  // History State
  const [scriptHistory, setScriptHistory] = useState<ScriptHistoryItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.HISTORY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  // Generation State
  const [status, setStatus] = useState<TTSStatus>(TTSStatus.IDLE);
  const [progressMessage, setProgressMessage] = useState('');
  const [error, setError] = useState('');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [segmentSummaries, setSegmentSummaries] = useState<SegmentSummary[]>([]);
  const [showSegmentsList, setShowSegmentsList] = useState(false);
  const [currentSegmentPreview, setCurrentSegmentPreview] = useState<string>('');
  const abortControllerRef = useRef<AbortController | null>(null);

  // Timeline & Buffer State
  const [progress, setProgress] = useState(0);
  const [processedChunks, setProcessedChunks] = useState(0);
  const [totalChunksCount, setTotalChunksCount] = useState(0);
  const pcmChunksRef = useRef<Uint8Array[]>([]);

  // Playback State
  const [playbackRate, setPlaybackRate] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(STORAGE_KEYS.PLAYBACK_RATE));
      if (!isNaN(saved) && saved >= 0.5 && saved <= 2.5) return saved;
    } catch {
      // ignore
    }
    return 1.0;
  });

  const [livePreview, setLivePreview] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LIVE_PREVIEW);
      if (saved !== null) return saved === 'true';
    } catch {
      // ignore
    }
    return true;
  });

  const [isPreviewPaused, setIsPreviewPaused] = useState(false);

  // Valid silent WAV URL for background playback keep-alive
  const [silentWavUrl, setSilentWavUrl] = useState<string>('');

  // Refs
  const audioRef = useRef<HTMLAudioElement>(null);
  const silentAudioRef = useRef<HTMLAudioElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const nextAudioStartTimeRef = useRef<number>(0);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const statusRef = useRef<TTSStatus>(status);
  const isPreviewPausedRef = useRef<boolean>(isPreviewPaused);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    isPreviewPausedRef.current = isPreviewPaused;
  }, [isPreviewPaused]);

  // Create valid silent WAV Blob URL & check server Gemini status on mount
  useEffect(() => {
    const url = createSilentWavUrl();
    setSilentWavUrl(url);
    checkServerGeminiStatus().then(setHasServerKey).catch(() => setHasServerKey(false));
    return () => {
      URL.revokeObjectURL(url);
    };
  }, []);

  // Persist user settings and draft cleanly
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.DARK, String(isDarkMode));
    } catch {
      // ignore
    }
    document.documentElement.classList.toggle('dark', isDarkMode);
    document.documentElement.style.colorScheme = isDarkMode ? 'dark' : 'light';
  }, [isDarkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.RPM, String(rpmLimit));
    } catch {
      // ignore
    }
  }, [rpmLimit]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.VOICE, selectedVoice);
    } catch {
      // ignore
    }
  }, [selectedVoice]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.LANGUAGE, selectedLanguage);
    } catch {
      // ignore
    }
  }, [selectedLanguage]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.INSTRUCTION, instruction);
    } catch {
      // ignore
    }
  }, [instruction]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.LIVE_PREVIEW, String(livePreview));
    } catch {
      // ignore
    }
  }, [livePreview]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PLAYBACK_RATE, String(playbackRate));
    } catch {
      // ignore
    }
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  useEffect(() => {
    try {
      // Cap saved draft to avoid blowing localStorage quota
      if (text.length <= 200000) {
        localStorage.setItem(STORAGE_KEYS.DRAFT, text);
      }
    } catch {
      // ignore quota overflow
    }
  }, [text]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(scriptHistory));
    } catch {
      // ignore
    }
  }, [scriptHistory]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.TTS_MODEL, ttsModel);
    } catch {
      // ignore
    }
  }, [ttsModel]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.INTELLIGENCE_MODEL, intelligenceModel);
    } catch {
      // ignore
    }
  }, [intelligenceModel]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ALLOW_MODEL_FALLBACK, String(allowModelFallback));
    } catch {
      // ignore
    }
  }, [allowModelFallback]);

  // Initialize Worker from Blob
  useEffect(() => {
    const blob = new Blob([WORKER_CODE], { type: 'application/javascript' });
    const blobUrl = URL.createObjectURL(blob);
    workerRef.current = new Worker(blobUrl);

    return () => {
      workerRef.current?.terminate();
      URL.revokeObjectURL(blobUrl);
    };
  }, []);

  // Revoke audio URLs on change/unmount
  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  useEffect(() => {
    return () => {
      segmentSummaries.forEach((seg) => URL.revokeObjectURL(seg.wavUrl));
    };
  }, [segmentSummaries]);

  useEffect(() => {
    return () => {
      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {});
      }
    };
  }, []);

  // Sync editor content on initial mount
  useEffect(() => {
    if (editorRef.current && editorRef.current.innerText !== text) {
      editorRef.current.innerText = text;
    }
  }, []);

  // Keep Web Audio alive across background tab / lock screen transitions during generation
  useEffect(() => {
    const handleVisibility = () => {
      if (
        statusRef.current === TTSStatus.GENERATING &&
        !isPreviewPausedRef.current &&
        audioContextRef.current?.state === 'suspended'
      ) {
        audioContextRef.current.resume().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  const stopSilentAudio = useCallback(() => {
    if (silentAudioRef.current) {
      silentAudioRef.current.pause();
      silentAudioRef.current.currentTime = 0;
    }
  }, []);

  const updateEditorText = useCallback(
    (nextText: string, clearUndo = false) => {
      const clamped = nextText.length > MAX_CHARS ? nextText.slice(0, MAX_CHARS) : nextText;
      if (nextText.length > MAX_CHARS) {
        setError(`Script trimmed to the maximum ${MAX_CHARS.toLocaleString()} characters.`);
      }
      if (editorRef.current && editorRef.current.innerText !== clamped) {
        editorRef.current.innerText = clamped;
      }
      setText(clamped);
      if (clearUndo) {
        setUndoDraft(null);
      }
      if (detectedSpeakers.length > 0) {
        setDetectedSpeakers([]);
        setSpeakersStaleNotice(true);
      }
    },
    [detectedSpeakers.length]
  );

  const handleInput = () => {
    if (editorRef.current) {
      const raw = editorRef.current.innerText;
      if (raw.length > MAX_CHARS) {
        const sliced = raw.slice(0, MAX_CHARS);
        editorRef.current.innerText = sliced;
        setText(sliced);
        setError(`Maximum script length is ${MAX_CHARS.toLocaleString()} characters.`);
      } else {
        setText(raw);
      }
      if (detectedSpeakers.length > 0) {
        setDetectedSpeakers([]);
        setSpeakersStaleNotice(true);
      }
    }
  };

  // Safe plain-text paste sanitization so external HTML never injects hidden nodes
  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const plain = e.clipboardData.getData('text/plain');
    if (!plain) return;

    const currentLen = editorRef.current?.innerText.length || 0;
    const allowed = MAX_CHARS - currentLen;
    if (allowed <= 0) {
      setError(`Maximum script length of ${MAX_CHARS.toLocaleString()} characters reached.`);
      return;
    }

    const insertText = plain.length > allowed ? plain.slice(0, allowed) : plain;
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      range.deleteContents();
      const textNode = document.createTextNode(insertText);
      range.insertNode(textNode);
      range.setStartAfter(textNode);
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
    } else if (editorRef.current) {
      editorRef.current.innerText += insertText;
    }

    handleInput();
  };

  const handleDocumentExtract = (extractedText: string, mode: 'replace' | 'append') => {
    const trimmedCurrent = text.trim();
    const isCustomDraft = trimmedCurrent.length > 0 && trimmedCurrent !== DEFAULT_TEXT.trim();

    if (mode === 'append' && trimmedCurrent.length > 0) {
      updateEditorText(`${trimmedCurrent}\n\n${extractedText}`, true);
    } else {
      if (isCustomDraft) {
        setUndoDraft(text);
      } else {
        setUndoDraft(null);
      }
      updateEditorText(extractedText, false);
    }
  };

  const handleUndoImport = () => {
    if (undoDraft !== null) {
      updateEditorText(undoDraft, true);
    }
  };

  const handleSaveApiKeys = (keys: string[], rememberInBrowser: boolean) => {
    setApiKeys(keys);
    apiKeysRef.current = keys;
    setRememberKeys(rememberInBrowser);
    try {
      localStorage.setItem(STORAGE_KEYS.REMEMBER_KEYS, String(rememberInBrowser));
      if (rememberInBrowser) {
        localStorage.setItem(STORAGE_KEYS.API_KEYS, JSON.stringify(keys));
        sessionStorage.removeItem(STORAGE_KEYS.API_KEYS_SESSION);
      } else {
        sessionStorage.setItem(STORAGE_KEYS.API_KEYS_SESSION, JSON.stringify(keys));
        localStorage.removeItem(STORAGE_KEYS.API_KEYS);
      }
    } catch {
      // ignore storage issues
    }
  };

  const handleDisconnectApiKey = () => {
    setApiKeys([]);
    apiKeysRef.current = [];
    try {
      localStorage.removeItem(STORAGE_KEYS.API_KEYS);
      sessionStorage.removeItem(STORAGE_KEYS.API_KEYS_SESSION);
    } catch {
      // ignore
    }
  };

  const workerRpc = useCallback((type: string, payload: any, transfer?: Transferable[]): Promise<any> => {
    return new Promise((resolve, reject) => {
      if (!workerRef.current) return reject(new Error('Audio worker not initialized'));

      const id = Math.random().toString(36).substring(2, 11);

      const handler = (e: MessageEvent) => {
        if (e.data.id === id) {
          workerRef.current?.removeEventListener('message', handler);
          if (e.data.type === 'ERROR') {
            reject(new Error(e.data.payload));
          } else {
            resolve(e.data.payload);
          }
        }
      };

      workerRef.current.addEventListener('message', handler);
      workerRef.current.postMessage({ type, payload, id }, transfer || []);
    });
  }, []);

  // --- SMART KEY POOL LOGIC ---
  const getKeyStatus = useCallback(
    (key: string, now: number) => {
      if (!requestHistoryRef.current[key]) {
        requestHistoryRef.current[key] = [];
      }
      requestHistoryRef.current[key] = requestHistoryRef.current[key].filter(
        (timestamp) => now - timestamp < RATE_WINDOW_MS
      );
      const history = requestHistoryRef.current[key];
      const count = history.length;
      let waitTime = 0;

      if (count >= rpmLimit) {
        const oldestRequestTime = history[0];
        const timeSinceOldest = now - oldestRequestTime;
        waitTime = Math.max(0, RATE_WINDOW_MS - timeSinceOldest + 1000);
      }
      return { key, waitTime, count };
    },
    [rpmLimit]
  );

  const getBestKey = useCallback(() => {
    const keys = apiKeysRef.current;
    if (keys.length === 0) return null;

    const now = Date.now();
    const statuses = keys.map((k) => getKeyStatus(k, now));
    statuses.sort((a, b) => {
      if (a.waitTime !== b.waitTime) return a.waitTime - b.waitTime;
      return a.count - b.count;
    });

    return statuses[0];
  }, [getKeyStatus]);

  const recordKeyUsage = useCallback((key: string) => {
    if (!requestHistoryRef.current[key]) requestHistoryRef.current[key] = [];
    requestHistoryRef.current[key].push(Date.now());
  }, []);

  const getKeyForUtilityRequest = useCallback((): string | null => {
    const best = getBestKey();
    if (!best) return null;
    recordKeyUsage(best.key);
    return best.key;
  }, [getBestKey, recordKeyUsage]);

  const handleSkipKey = () => {
    const currentKey = activeKeyRef.current;
    if (!currentKey) return;

    const now = Date.now();
    requestHistoryRef.current[currentKey] = [];
    for (let i = 0; i < rpmLimit + 1; i++) {
      requestHistoryRef.current[currentKey].push(now);
    }

    setProgressMessage(`Skipping Key ${apiKeysRef.current.indexOf(currentKey) + 1}... switching...`);
  };

  // --- DOWNLOAD LOGIC (Zero-copy Blob creation) ---
  const handleDownload = () => {
    if (audioUrl && status === TTSStatus.SUCCESS) {
      const link = document.createElement('a');
      link.href = audioUrl;
      link.download = `gemini-speech-${Date.now()}.wav`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }
    handleDownloadPartial();
  };

  const handleDownloadPartial = () => {
    if (pcmChunksRef.current.length === 0) return;
    try {
      const blob = createWavBlobFromChunks(pcmChunksRef.current, 24000);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `gemini-speech-partial-${processedChunks}-segments.wav`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError('Failed to create WAV file.');
    }
  };

  // --- VOICE PREVIEW LOGIC ---
  const handleVoicePreview = async (voiceName: string): Promise<string> => {
    const legacyCacheKey = `preview_sample_${ttsModel}_${voiceName}`;
    try {
      localStorage.removeItem(legacyCacheKey);
    } catch {
      // ignore storage access issues
    }
    const cacheKey = `preview_sample_v2_${ttsModel}_${voiceName}`;
    const cachedBase64 = localStorage.getItem(cacheKey);

    if (cachedBase64) {
      const binaryString = atob(cachedBase64);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: 'audio/wav' });
      return URL.createObjectURL(blob);
    }

    if (apiKeysRef.current.length === 0 && !hasServerKey) {
      setError('Connect a Google Gemini API key to preview voices.');
      setIsApiModalOpen(true);
      throw new Error('Connect an API key first to generate voice previews.');
    }

    const voiceData = VOICES.find((v) => v.name === voiceName);
    const article = /^[aeiou]/i.test(voiceData?.style || '') ? 'an' : 'a';
    const sampleText = `Hello! I am ${voiceName}. I have ${article} ${voiceData?.style.toLowerCase()} voice.`;

    const keyData = apiKeysRef.current.length > 0 ? getBestKey() : null;
    const keyToUse = keyData ? keyData.key : apiKeysRef.current[0] || '';
    if (keyToUse) recordKeyUsage(keyToUse);

    const base64Audio = await generateSpeechFromText(
      {
        text: sampleText,
        instruction: 'Speak naturally and clearly.',
        voice: voiceName,
        language: 'en',
        model: ttsModel,
        allowFallback: allowModelFallback,
      },
      keyToUse
    );

    const binaryString = atob(base64Audio);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    const wavBuffer = pcmToWav(bytes.buffer as ArrayBuffer);

    const wavUint8 = new Uint8Array(wavBuffer);
    let binary = '';
    for (let i = 0; i < wavUint8.byteLength; i++) {
      binary += String.fromCharCode(wavUint8[i]);
    }
    const wavBase64 = btoa(binary);

    try {
      localStorage.setItem(cacheKey, wavBase64);
    } catch {
      // ignore full storage
    }

    const blob = new Blob([wavBuffer], { type: 'audio/wav' });
    return URL.createObjectURL(blob);
  };

  // --- LIVE PREVIEW AUDIO CONTEXT ---
  const initAudioContext = () => {
    if (!livePreview) return;
    try {
      if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        audioContextRef.current = new AudioContextClass();

        analyserRef.current = audioContextRef.current.createAnalyser();
        analyserRef.current.smoothingTimeConstant = 0.8;
        analyserRef.current.fftSize = 256;
        analyserRef.current.connect(audioContextRef.current.destination);

        nextAudioStartTimeRef.current = audioContextRef.current.currentTime;
      } else if (audioContextRef.current.state === 'suspended') {
        audioContextRef.current.resume().catch(() => {});
      }
      setIsPreviewPaused(false);
    } catch (e) {
      console.warn('Web Audio API error:', e);
    }
  };

  const playChunkLive = async (float32Data: Float32Array) => {
    if (!audioContextRef.current || !livePreview || !analyserRef.current) return;
    try {
      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended' && !isPreviewPausedRef.current) {
        await ctx.resume().catch(() => {});
      }
      const buffer = ctx.createBuffer(1, float32Data.length, 24000);
      buffer.getChannelData(0).set(float32Data);

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(analyserRef.current);

      const startTime = Math.max(ctx.currentTime, nextAudioStartTimeRef.current);
      source.start(startTime);
      nextAudioStartTimeRef.current = startTime + buffer.duration;
    } catch (e) {
      console.warn('Live preview scheduling error:', e);
    }
  };

  const togglePreviewPause = () => {
    if (!audioContextRef.current) return;
    if (audioContextRef.current.state === 'running') {
      audioContextRef.current.suspend();
      silentAudioRef.current?.pause();
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
      setIsPreviewPaused(true);
    } else if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
      silentAudioRef.current?.play().catch(() => {});
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
      setIsPreviewPaused(false);
    }
  };

  // --- MEDIA SESSION WIRING FOR FINISHED PLAYER ---
  const wireFinishedPlayerMediaSession = useCallback(() => {
    if (!('mediaSession' in navigator)) return;
    const titleSnippet = text.trim().split('\n')[0].slice(0, 60) || 'Generated Speech';
    navigator.mediaSession.metadata = new MediaMetadata({
      title: titleSnippet,
      artist: 'Gemini Voice Studio',
      album: selectedVoice,
    });
    navigator.mediaSession.setActionHandler('play', () => {
      audioRef.current?.play().catch(() => {});
    });
    navigator.mediaSession.setActionHandler('pause', () => {
      audioRef.current?.pause();
    });
    navigator.mediaSession.setActionHandler('seekbackward', (details) => {
      if (audioRef.current) {
        audioRef.current.currentTime = Math.max(0, audioRef.current.currentTime - (details.seekOffset || 10));
      }
    });
    navigator.mediaSession.setActionHandler('seekforward', (details) => {
      if (audioRef.current) {
        audioRef.current.currentTime = Math.min(
          audioRef.current.duration || Infinity,
          audioRef.current.currentTime + (details.seekOffset || 10)
        );
      }
    });
    navigator.mediaSession.setActionHandler('stop', () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'none';
    });
  }, [selectedVoice, text]);

  // --- SPEAKER DETECTION ---
  const handleDetectSpeakers = async (): Promise<SpeakerSegment[] | null> => {
    const currentText = (editorRef.current?.innerText ?? text).trim();
    if (!currentText) {
      setError('Please enter or import some text before detecting speakers.');
      return null;
    }

    if (apiKeysRef.current.length === 0 && !hasServerKey) {
      setError('Connect a Google Gemini API key to detect speakers.');
      setIsApiModalOpen(true);
      return null;
    }

    setIsDetecting(true);
    setError('');
    setSpeakersStaleNotice(false);

    try {
      const keyData = apiKeysRef.current.length > 0 ? getBestKey() : null;
      const keyToUse = keyData ? keyData.key : apiKeysRef.current[0] || '';
      if (keyToUse) recordKeyUsage(keyToUse);

      const segments = await detectSpeakers(currentText, keyToUse, undefined, intelligenceModel);
      setDetectedSpeakers(segments);

      const uniqueSpeakers: string[] = Array.from(new Set(segments.map((s) => s.speaker)));
      const newMap: Record<string, string> = {};
      uniqueSpeakers.forEach((speaker: string, idx: number) => {
        newMap[speaker] = speakerVoiceMap[speaker] || VOICES[idx % VOICES.length].name;
      });
      setSpeakerVoiceMap(newMap);
      setIsMultiSpeaker(true);
      return segments;
    } catch (err: any) {
      setError(err?.message || 'Failed to detect speakers.');
      return null;
    } finally {
      setIsDetecting(false);
    }
  };

  // --- SAVE TO HISTORY ---
  const saveToHistory = (scriptText: string) => {
    const trimmed = scriptText.trim();
    if (!trimmed || trimmed === DEFAULT_TEXT.trim()) return;

    const firstLine = trimmed.split('\n')[0].trim();
    const title = firstLine.length > 48 ? `${firstLine.slice(0, 48)}...` : firstLine;

    const entry: ScriptHistoryItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: title || 'Untitled Script',
      text: trimmed.slice(0, 50000),
      voice: selectedVoice,
      language: selectedLanguage,
      instruction,
      createdAt: Date.now(),
    };

    setScriptHistory((prev) => {
      const deduped = prev.filter((item) => item.text !== entry.text);
      return [entry, ...deduped].slice(0, 15);
    });
  };

  // --- STOP / CANCEL ---
  const handleStop = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;

    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    stopSilentAudio();
    if ('mediaSession' in navigator) {
      navigator.mediaSession.playbackState = 'none';
    }
    setStatus(TTSStatus.IDLE);
    setProgressMessage('Stopped.');
    setCurrentSegmentPreview('');
    setActiveKeyIndex(null);
    activeKeyRef.current = null;
  }, [stopSilentAudio]);

  // --- MAIN GENERATE FLOW ---
  const handleGenerate = async () => {
    if (apiKeysRef.current.length === 0 && !hasServerKey) {
      setError('Connect at least one Google Gemini API key to generate speech.');
      setIsApiModalOpen(true);
      return;
    }

    const currentText = (editorRef.current?.innerText ?? text).trim();
    if (!currentText) {
      setError('Enter or import some text first.');
      return;
    }
    if (currentText.length > MAX_CHARS) {
      setError(`Script exceeds ${MAX_CHARS.toLocaleString()} characters. Please trim or split it first.`);
      return;
    }

    // If Multi-Speaker mode is on and text was edited or speakers aren't detected yet, auto-detect now so stale text is never read
    let activeSegments = detectedSpeakers;
    if (isMultiSpeaker && (activeSegments.length === 0 || speakersStaleNotice)) {
      const freshSegments = await handleDetectSpeakers();
      if (!freshSegments || freshSegments.length === 0) return;
      activeSegments = freshSegments;
    }

    // Clean previous URLs and buffers
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    segmentSummaries.forEach((seg) => URL.revokeObjectURL(seg.wavUrl));
    setAudioUrl(null);
    setSegmentSummaries([]);
    setShowSegmentsList(false);
    pcmChunksRef.current = [];

    setStatus(TTSStatus.GENERATING);
    setError('');
    setProgress(0);
    setProcessedChunks(0);
    setActiveKeyIndex(null);
    activeKeyRef.current = null;

    initAudioContext();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    if (silentAudioRef.current && silentWavUrl) {
      silentAudioRef.current.play().catch(() => {});
    }

    if ('mediaSession' in navigator) {
      const titleSnippet = currentText.split('\n')[0].slice(0, 60) || 'Voice Studio Generation';
      navigator.mediaSession.metadata = new MediaMetadata({
        title: titleSnippet,
        artist: 'Gemini Voice Studio',
      });
      navigator.mediaSession.playbackState = 'playing';
      navigator.mediaSession.setActionHandler('play', () => {
        silentAudioRef.current?.play().catch(() => {});
        if (audioContextRef.current?.state === 'suspended') {
          audioContextRef.current.resume().catch(() => {});
          setIsPreviewPaused(false);
        }
        if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        silentAudioRef.current?.pause();
        if (audioContextRef.current?.state === 'running') {
          audioContextRef.current.suspend().catch(() => {});
          setIsPreviewPaused(true);
        }
        if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
      });
      navigator.mediaSession.setActionHandler('stop', () => {
        handleStop();
      });
    }

    try {
      setProgressMessage('Analyzing text structure...');
      let generationChunks: { text: string; voice: string }[] = [];

      if (isMultiSpeaker && activeSegments.length > 0) {
        for (const segment of activeSegments) {
          const chunks: string[] = await workerRpc('SPLIT_TEXT', {
            text: segment.text,
            chunkSize: CHUNK_SIZE,
          });
          chunks.forEach((c) => {
            if (c.trim()) {
              generationChunks.push({
                text: c,
                voice: speakerVoiceMap[segment.speaker] || selectedVoice,
              });
            }
          });
        }
      } else {
        const chunks: string[] = await workerRpc('SPLIT_TEXT', {
          text: currentText,
          chunkSize: CHUNK_SIZE,
        });
        generationChunks = chunks
          .filter((c) => c.trim().length > 0)
          .map((c) => ({ text: c, voice: selectedVoice }));
      }

      if (generationChunks.length === 0) {
        throw new Error('No speakable text found.');
      }

      setTotalChunksCount(generationChunks.length);
      saveToHistory(currentText);

      const dynamicKeyProvider = (peek: boolean = false) => {
        if (apiKeysRef.current.length === 0) {
          return '';
        }
        const best = getBestKey();
        if (!best) throw new Error('No API keys available.');

        if (!peek) {
          const idx = apiKeysRef.current.indexOf(best.key);
          if (idx !== -1 && activeKeyRef.current !== best.key) {
            activeKeyRef.current = best.key;
            setActiveKeyIndex(idx + 1);
          }
          recordKeyUsage(best.key);
        }
        return best.key;
      };

      const builtSegments: SegmentSummary[] = [];

      for (let i = 0; i < generationChunks.length; i++) {
        if (controller.signal.aborted) throw new Error('Generation cancelled.');

        let bestKeyData = getBestKey();

        while (bestKeyData && bestKeyData.waitTime > 0) {
          if (controller.signal.aborted) throw new Error('Generation cancelled.');

          const waitSeconds = Math.ceil(bestKeyData.waitTime / 1000);
          const keyIndex = apiKeysRef.current.indexOf(bestKeyData.key) + 1;

          setProgressMessage(
            `All keys busy (RPM Limit: ${rpmLimit}). Cooling down: ${waitSeconds}s... (Key ${keyIndex})`
          );

          await new Promise((r) => setTimeout(r, 250));
          bestKeyData = getBestKey();
        }

        const chunk = generationChunks[i];
        setCurrentSegmentPreview(chunk.text.slice(0, 140) + (chunk.text.length > 140 ? '...' : ''));
        setProgressMessage(`Rendering segment ${i + 1} of ${generationChunks.length}`);

        const previousContext =
          i > 0 && generationChunks[i].voice === generationChunks[i - 1].voice
            ? generationChunks[i - 1].text.slice(-200)
            : undefined;

        let segmentModelUsed = ttsModel;
        const base64Audio = await generateSpeechFromText(
          {
            text: chunk.text,
            instruction,
            voice: chunk.voice,
            language: selectedLanguage,
            previousContext,
            model: ttsModel,
            allowFallback: allowModelFallback,
          },
          dynamicKeyProvider,
          (statusMsg) => {
            if (
              statusMsg.includes('limit') ||
              statusMsg.includes('Cooling') ||
              statusMsg.includes('Verifying') ||
              statusMsg.includes('Retrying') ||
              statusMsg.includes('Skipping') ||
              statusMsg.includes('switching to')
            ) {
              setProgressMessage(statusMsg);
            }
          },
          controller.signal,
          (usedModel) => {
            segmentModelUsed = usedModel;
          }
        );

        if (controller.signal.aborted) throw new Error('Generation cancelled.');

        const result = await workerRpc('PROCESS_PCM', { base64: base64Audio });
        const { pcmUint8, float32 } = result as { pcmUint8: Uint8Array; float32: Float32Array };

        pcmChunksRef.current.push(pcmUint8);

        const segBlob = createWavBlobFromChunks([pcmUint8], 24000);
        const segUrl = URL.createObjectURL(segBlob);
        builtSegments.push({
          index: i + 1,
          voice: chunk.voice,
          charCount: chunk.text.length,
          previewText: chunk.text.slice(0, 90) + (chunk.text.length > 90 ? '...' : ''),
          wavUrl: segUrl,
          modelUsed: segmentModelUsed,
        });
        setSegmentSummaries([...builtSegments]);

        if (livePreview) {
          playChunkLive(float32);
        }

        setProcessedChunks(i + 1);
        setProgress(((i + 1) / generationChunks.length) * 100);
      }

      setProgressMessage('Finalizing audio...');

      // Zero-copy WAV Blob directly from PCM chunks
      const blob = createWavBlobFromChunks(pcmChunksRef.current, 24000);
      const url = URL.createObjectURL(blob);

      setAudioUrl(url);
      setStatus(TTSStatus.SUCCESS);
      setProgressMessage('');
      setCurrentSegmentPreview('');
      setActiveKeyIndex(null);
      activeKeyRef.current = null;

      // Stop silent keep-alive audio now that generation completed
      stopSilentAudio();
      if ('mediaSession' in navigator) {
        navigator.mediaSession.playbackState = 'none';
      }
    } catch (err: any) {
      stopSilentAudio();
      if ('mediaSession' in navigator) {
        navigator.mediaSession.playbackState = 'none';
      }

      if (err?.message === 'Cancelled.' || err?.message?.includes('cancelled')) {
        setStatus(TTSStatus.IDLE);
        setProgressMessage('Stopped by user.');
      } else {
        setError(err?.message || 'An unexpected error occurred.');
        setStatus(TTSStatus.ERROR);
        setProgressMessage('');
      }
      setCurrentSegmentPreview('');
      setActiveKeyIndex(null);
      activeKeyRef.current = null;
    } finally {
      abortControllerRef.current = null;
    }
  };

  // --- COMPUTED METRICS ---
  const isGenerating = status === TTSStatus.GENERATING;
  const isRateLimit =
    progressMessage.toLowerCase().includes('cooling') || progressMessage.toLowerCase().includes('limit');
  const keyCount = apiKeys.length;
  const hasAnyApiAccess = keyCount > 0 || hasServerKey;
  const charCount = text.length;
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const estSeconds = Math.max(0, Math.round(wordCount / 2.4));
  const estMinutes = Math.floor(estSeconds / 60);
  const estRemSeconds = estSeconds % 60;
  const estDurationLabel =
    wordCount === 0 ? '0s' : estMinutes > 0 ? `~${estMinutes}m ${estRemSeconds}s` : `~${estSeconds}s`;

  const hasCustomDraft = text.trim().length > 0 && text.trim() !== DEFAULT_TEXT.trim();

  return (
    <div className={isDarkMode ? 'dark' : ''}>
      <audio ref={silentAudioRef} id="background-audio" loop playsInline src={silentWavUrl || undefined} />

      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-4 sm:py-6 flex flex-col gap-5">
          {/* Compact Top Header */}
          <header className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="min-w-0">
              <h1 className="text-base sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
                Gemini Voice Studio
              </h1>
              <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400">
                Long-form speech, multi-speaker dialogue &amp; background listening
              </p>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setIsHelpOpen(true)}
                aria-label="How this app works"
                title="How it works"
                className="p-2 min-w-[38px] sm:min-w-[40px] min-h-[38px] sm:min-h-[40px] flex items-center justify-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <HelpCircle className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsHistoryOpen(true)}
                aria-label="Open recent scripts"
                title="Recent Scripts"
                className="p-2 sm:px-3 min-w-[38px] sm:min-w-[40px] min-h-[38px] sm:min-h-[40px] flex items-center justify-center gap-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <History className="w-4 h-4" />
                <span className="hidden md:inline">History</span>
              </button>

              <button
                type="button"
                onClick={() => setIsModelsOpen(true)}
                aria-label="Choose Google AI models"
                title="Switch Google AI Models (Speech & OCR)"
                className="p-2 sm:px-3 min-w-[38px] sm:min-w-[40px] min-h-[38px] sm:min-h-[40px] flex items-center justify-center gap-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:border-indigo-300 dark:hover:border-indigo-700 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Cpu className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span className="hidden sm:inline">{getModelShortLabel(ttsModel)}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsSettingsOpen(true)}
                aria-label="Settings and RPM limits"
                title="Settings & Limits"
                className="p-2 min-w-[38px] sm:min-w-[40px] min-h-[38px] sm:min-h-[40px] flex items-center justify-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Settings className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsApiModalOpen(true)}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-2 min-h-[38px] sm:min-h-[40px] rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
                  hasAnyApiAccess
                    ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                    : 'bg-indigo-600 hover:bg-indigo-500 border-indigo-600 text-white'
                }`}
              >
                {keyCount > 0 ? (
                  keyCount > 1 ? (
                    <Layers className="w-4 h-4" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )
                ) : hasServerKey ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Key className="w-4 h-4" />
                )}
                <span>
                  {keyCount > 0
                    ? isRateLimit
                      ? 'Add Keys'
                      : `${keyCount} Key${keyCount > 1 ? 's' : ''}`
                    : hasServerKey
                    ? 'API Ready'
                    : 'Connect API'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIsDarkMode(!isDarkMode)}
                aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                title={isDarkMode ? 'Light mode' : 'Dark mode'}
                className="p-2 min-w-[38px] sm:min-w-[40px] min-h-[38px] sm:min-h-[40px] flex items-center justify-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </header>

          <main className="flex flex-col lg:grid lg:grid-cols-12 gap-5 lg:min-h-[720px]">
            {/* Sidebar: Voice, Language, Speakers & Styles */}
            <aside className="lg:col-span-4 flex flex-col gap-4 order-2 lg:order-1">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm overflow-y-auto lg:max-h-[690px] custom-scrollbar space-y-6">
                <LanguageSelector
                  selectedLanguage={selectedLanguage}
                  onSelect={setSelectedLanguage}
                  disabled={isGenerating}
                />

                <div className="h-px bg-slate-200 dark:bg-slate-800" />

                <VoiceSelector
                  voices={VOICES}
                  selectedVoice={selectedVoice}
                  onSelect={setSelectedVoice}
                  disabled={isGenerating}
                  onPlayPreview={handleVoicePreview}
                />

                <div className="h-px bg-slate-200 dark:bg-slate-800" />

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                      <Users className="w-4 h-4 text-indigo-500" />
                      <span>Multi-Speaker Casting</span>
                    </h3>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isMultiSpeaker}
                      aria-label="Toggle Multi-Speaker Casting"
                      onClick={() => setIsMultiSpeaker(!isMultiSpeaker)}
                      disabled={isGenerating}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                        isMultiSpeaker ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          isMultiSpeaker ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  {isMultiSpeaker && (
                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-3.5 border border-slate-200 dark:border-slate-700 space-y-3">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleDetectSpeakers()}
                          disabled={isGenerating || isDetecting}
                          className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold py-2.5 px-3 rounded-lg transition-colors disabled:opacity-50"
                        >
                          {isDetecting ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Wand2 className="w-4 h-4" />
                          )}
                          <span>{isDetecting ? 'Detecting...' : 'Detect Speakers'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => updateEditorText(DIALOGUE_SAMPLE, false)}
                          disabled={isGenerating || isDetecting}
                          className="px-3 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-xs font-semibold text-slate-700 dark:text-slate-200 rounded-lg transition-colors whitespace-nowrap"
                          title="Load a sample multi-speaker dialogue script"
                        >
                          Sample
                        </button>
                      </div>

                      {speakersStaleNotice && (
                        <p className="text-xs text-amber-700 dark:text-amber-300">
                          Script changed — click Detect Speakers before generating to use updated lines.
                        </p>
                      )}

                      {detectedSpeakers.length > 0 && (
                        <div className="space-y-2.5 pt-1">
                          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                            Assigned Voices ({detectedSpeakers.length} lines)
                          </p>
                          {(Array.from(new Set(detectedSpeakers.map((s) => s.speaker))) as string[]).map(
                            (speaker) => (
                              <div key={speaker} className="flex items-center justify-between gap-3">
                                <span
                                  className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate w-1/2"
                                  title={speaker}
                                >
                                  {speaker}
                                </span>
                                <select
                                  aria-label={`Voice for ${speaker}`}
                                  value={speakerVoiceMap[speaker] || selectedVoice}
                                  onChange={(e) =>
                                    setSpeakerVoiceMap((prev) => ({
                                      ...prev,
                                      [speaker]: e.target.value,
                                    }))
                                  }
                                  disabled={isGenerating}
                                  className="w-1/2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs px-2.5 py-2 focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                                >
                                  {VOICES.map((v) => (
                                    <option key={v.name} value={v.name}>
                                      {v.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="h-px bg-slate-200 dark:bg-slate-800" />

                <StylePresets
                  presets={PRESETS}
                  selectedInstruction={instruction}
                  onSelect={setInstruction}
                  disabled={isGenerating}
                />
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex gap-3 items-start">
                <div className="bg-indigo-50 dark:bg-indigo-900/30 p-2 rounded-lg shrink-0">
                  <Zap className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                </div>
                <div className="text-xs space-y-1 min-w-0 flex-1">
                  <p className="font-semibold text-slate-800 dark:text-slate-100">
                    Smart Key Pool · <span className="font-mono tabular-nums">{rpmLimit}</span> RPM/key
                  </p>
                  <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                    Speech: <span className="font-mono text-slate-700 dark:text-slate-200">{ttsModel}</span> · OCR:{' '}
                    <span className="font-mono text-slate-700 dark:text-slate-200">{intelligenceModel}</span>{' '}
                    <button
                      type="button"
                      onClick={() => setIsModelsOpen(true)}
                      className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
                    >
                      Change model
                    </button>
                  </p>
                </div>
              </div>
            </aside>

            {/* Main Workspace: Toolbar, Editor, Progress & Player */}
            <section className="lg:col-span-8 flex flex-col order-1 lg:order-2">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm flex flex-col flex-1 overflow-hidden">
                {/* Toolbar */}
                <div className="flex flex-wrap items-center gap-2 p-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 shrink-0">
                  <div className="flex-1 min-w-[180px]">
                    <input
                      type="text"
                      value={instruction}
                      onChange={(e) => setInstruction(e.target.value)}
                      placeholder="Style Direction (e.g. 'Whisper urgently...')"
                      aria-label="Style direction instruction"
                      disabled={isGenerating}
                      className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                    />
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setIsDocumentScannerOpen(true)}
                      disabled={isGenerating}
                      className="flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-xs font-semibold border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50 whitespace-nowrap"
                      title="Import text from PDF, DOCX, TXT, MD, or Image"
                    >
                      <FileText className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Import</span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={livePreview}
                      onClick={() => setLivePreview(!livePreview)}
                      disabled={isGenerating}
                      className={`flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap disabled:opacity-50 ${
                        livePreview
                          ? 'bg-indigo-50 dark:bg-indigo-900/30 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-200'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                      title="Stream audio segments live as they finish generating"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Preview: {livePreview ? 'On' : 'Off'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => updateEditorText(DEFAULT_TEXT, true)}
                      disabled={isGenerating}
                      className="flex items-center gap-1.5 px-2.5 py-2 min-h-[40px] rounded-lg text-xs font-medium border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50 whitespace-nowrap"
                      title="Load starter sample script"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Sample</span>
                    </button>

                    {text.trim().length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setUndoDraft(text);
                          updateEditorText('', false);
                        }}
                        disabled={isGenerating}
                        aria-label="Clear script text"
                        title="Clear text"
                        className="flex items-center gap-1 px-2.5 py-2 min-h-[40px] rounded-lg text-xs font-medium border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-red-600 hover:border-red-300 dark:hover:text-red-400 transition-colors disabled:opacity-50 whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Clear</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Undo banner after replacing draft or clearing */}
                {undoDraft !== null && (
                  <div className="bg-indigo-50 dark:bg-indigo-900/25 border-b border-indigo-200 dark:border-indigo-800/40 px-4 py-2 flex items-center justify-between gap-3 text-xs">
                    <span className="text-indigo-900 dark:text-indigo-200 font-medium">
                      Previous draft replaced. Want it back?
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={handleUndoImport}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Undo</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setUndoDraft(null)}
                        className="text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 px-1.5"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                )}

                {/* Main Script Editor */}
                <div className="flex-1 relative min-h-[260px] lg:min-h-[340px]">
                  <div
                    ref={editorRef}
                    role="textbox"
                    aria-multiline="true"
                    aria-label="Script text editor"
                    contentEditable={!isGenerating}
                    onInput={handleInput}
                    onPaste={handlePaste}
                    data-placeholder="Type, paste, or import your text here..."
                    className="rich-text-editor w-full h-full min-h-[260px] max-h-[460px] lg:max-h-[480px] p-5 sm:p-6 text-base leading-relaxed text-slate-800 dark:text-slate-100 focus:outline-none custom-scrollbar"
                    suppressContentEditableWarning={true}
                  />

                  {isGenerating && (
                    <div className="absolute inset-0 bg-white/60 dark:bg-slate-900/60 backdrop-blur-[1px] z-20 flex items-center justify-center p-6 pointer-events-none">
                      {currentSegmentPreview && (
                        <div className="max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-lg text-left space-y-1.5">
                          <p className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                            Currently rendering segment {Math.min(processedChunks + 1, Math.max(1, totalChunksCount))}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            {currentSegmentPreview}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Live Script Telemetry Bar (Word count, Char limit, Duration estimate) */}
                <div className="px-4 sm:px-6 py-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  <div className="flex items-center gap-3">
                    <span>{wordCount.toLocaleString()} words</span>
                    <span aria-hidden="true">·</span>
                    <span>Est. audio {estDurationLabel}</span>
                    {charCount > 100000 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-600 dark:text-amber-400 font-medium">
                          Long script (use Save So Far or Segments for easy export)
                        </span>
                      </>
                    )}
                  </div>
                  <span className={charCount > MAX_CHARS * 0.9 ? 'text-amber-600 font-semibold' : ''}>
                    {charCount.toLocaleString()} / {MAX_CHARS.toLocaleString()} chars
                  </span>
                </div>

                {/* Generation Progress Bar */}
                {isGenerating && (
                  <div className="border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-5 py-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                      <div className="flex items-center gap-2">
                        <span>Progress</span>
                        {activeKeyIndex !== null && (
                          <span className="text-indigo-600 dark:text-indigo-400">
                            · Using Key {activeKeyIndex}
                          </span>
                        )}
                      </div>
                      <span>{Math.round(progress)}% Complete</span>
                    </div>
                    <div className="relative h-2 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="absolute top-0 left-0 h-full bg-indigo-600 transition-all duration-300 ease-out"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <span className="text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                        Segment {Math.min(processedChunks + 1, Math.max(1, totalChunksCount))} /{' '}
                        {Math.max(1, totalChunksCount)}
                      </span>

                      <div className="flex items-center gap-2.5">
                        {isRateLimit ? (
                          <span className="text-xs text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{progressMessage}</span>
                          </span>
                        ) : (
                          <span className="text-xs text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>{progressMessage || 'Rendering...'}</span>
                          </span>
                        )}

                        {keyCount > 1 && (
                          <button
                            type="button"
                            onClick={handleSkipKey}
                            className="px-2.5 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-amber-400 hover:text-amber-600 transition-colors flex items-center gap-1"
                            title="Force switch to another API key"
                          >
                            <FastForward className="w-3 h-3" />
                            <span>Skip Key</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Error Banner */}
                {error && (
                  <div className="bg-red-50 dark:bg-red-900/20 border-t border-red-200 dark:border-red-900/40 px-5 py-3 flex items-center gap-3">
                    <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0" />
                    <p className="text-xs sm:text-sm text-red-700 dark:text-red-300 font-medium flex-1">
                      {error}
                    </p>
                    <button
                      type="button"
                      onClick={() => setError('')}
                      className="text-xs font-semibold text-red-600 dark:text-red-300 hover:underline px-2 py-1"
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                {/* Action Bar & Audio Player */}
                <div className="p-4 sm:p-5 bg-slate-50/80 dark:bg-slate-800/30 border-t border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-stretch md:items-center gap-4 shrink-0">
                  <div
                    className={`flex-1 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden ${
                      status === TTSStatus.SUCCESS ? 'p-0' : 'p-2.5 flex items-center min-h-[56px]'
                    }`}
                  >
                    {status === TTSStatus.SUCCESS && audioUrl ? (
                      <div className="w-full flex flex-col">
                        <audio
                          ref={audioRef}
                          controls
                          src={audioUrl}
                          onLoadedMetadata={() => {
                            if (audioRef.current) audioRef.current.playbackRate = playbackRate;
                          }}
                          onPlay={() => {
                            if (audioRef.current) audioRef.current.playbackRate = playbackRate;
                            wireFinishedPlayerMediaSession();
                            if ('mediaSession' in navigator) {
                              navigator.mediaSession.playbackState = 'playing';
                            }
                          }}
                          onPause={() => {
                            if ('mediaSession' in navigator) {
                              navigator.mediaSession.playbackState = 'paused';
                            }
                          }}
                          onEnded={() => {
                            if ('mediaSession' in navigator) {
                              navigator.mediaSession.playbackState = 'none';
                            }
                          }}
                          className="w-full h-12 block focus:outline-none"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800">
                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={handleDownload}
                              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1.5 py-1"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download Full Audio (.wav)</span>
                            </button>

                            {segmentSummaries.length > 1 && (
                              <button
                                type="button"
                                onClick={() => setShowSegmentsList(!showSegmentsList)}
                                className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 flex items-center gap-1 py-1 px-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                              >
                                <span>Segments ({segmentSummaries.length})</span>
                                {showSegmentsList ? (
                                  <ChevronUp className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                          </div>

                          {/* Speed Controls */}
                          <div className="flex items-center gap-1" role="group" aria-label="Playback speed">
                            <Gauge className="w-3.5 h-3.5 text-slate-400 mr-1" />
                            {SPEED_OPTIONS.map((rate) => (
                              <button
                                key={rate}
                                type="button"
                                onClick={() => setPlaybackRate(rate)}
                                className={`px-2 py-1 rounded text-[11px] font-mono tabular-nums font-semibold transition-colors ${
                                  playbackRate === rate
                                    ? 'bg-indigo-600 text-white'
                                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                                }`}
                              >
                                {rate}x
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : isGenerating ? (
                      <div className="w-full flex items-center justify-between gap-3 px-2">
                        <div className="flex-1 min-w-[60px]">
                          <AudioVisualizer
                            analyser={analyserRef.current}
                            isGenerating={livePreview && !isPreviewPaused}
                          />
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {livePreview && (
                            <button
                              type="button"
                              onClick={togglePreviewPause}
                              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                                isPreviewPaused
                                  ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-300 text-amber-700 dark:text-amber-300'
                                  : 'bg-indigo-50 dark:bg-indigo-900/30 border-indigo-300 text-indigo-700 dark:text-indigo-200'
                              }`}
                            >
                              {isPreviewPaused ? (
                                <Play className="w-3.5 h-3.5 fill-current" />
                              ) : (
                                <Pause className="w-3.5 h-3.5 fill-current" />
                              )}
                              <span>{isPreviewPaused ? 'Resume' : 'Pause'}</span>
                            </button>
                          )}

                          {processedChunks > 0 && (
                            <button
                              type="button"
                              onClick={handleDownloadPartial}
                              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border bg-emerald-50 dark:bg-emerald-900/20 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-100 transition-colors"
                              title="Download segments generated so far"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>Save So Far</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={handleStop}
                            className="flex items-center gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 px-3 py-2 rounded-lg border border-red-200 dark:border-red-900/40 transition-colors"
                          >
                            <StopCircle className="w-4 h-4" />
                            <span>Stop</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="w-full flex flex-wrap items-center justify-between gap-2 px-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>
                          {progressMessage
                            ? progressMessage
                            : hasCustomDraft
                            ? 'Ready to generate speech'
                            : 'Ready — try the starter text or paste your own'}
                        </span>
                        {pcmChunksRef.current.length > 0 && (
                          <button
                            type="button"
                            onClick={handleDownloadPartial}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-semibold"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download Partial ({processedChunks})</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {!isGenerating && (
                    <button
                      type="button"
                      onClick={handleGenerate}
                      disabled={!text.trim()}
                      className={`w-full md:w-auto px-7 py-3.5 min-h-[48px] rounded-xl font-bold text-white shadow-sm flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
                        !text.trim()
                          ? 'bg-slate-300 dark:bg-slate-700 cursor-not-allowed opacity-70'
                          : 'bg-indigo-600 hover:bg-indigo-500 active:scale-[0.99]'
                      }`}
                    >
                      {status === TTSStatus.SUCCESS ? (
                        <RefreshCcw className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4 fill-current" />
                      )}
                      <span>{status === TTSStatus.SUCCESS ? 'Regenerate' : 'Generate'}</span>
                    </button>
                  )}
                </div>

                {/* Collapsible Per-Segment Downloads */}
                {status === TTSStatus.SUCCESS && showSegmentsList && segmentSummaries.length > 1 && (
                  <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 p-4 space-y-2 max-h-56 overflow-y-auto custom-scrollbar">
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Individual Segments (safe downloads for long scripts)
                    </p>
                    {segmentSummaries.map((seg) => (
                      <div
                        key={seg.index}
                        className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-slate-800 dark:text-slate-100 tabular-nums">
                            Segment {seg.index} · {seg.voice} ({seg.charCount} chars)
                          </p>
                          <p className="text-slate-500 dark:text-slate-400 truncate">{seg.previewText}</p>
                        </div>
                        <a
                          href={seg.wavUrl}
                          download={`gemini-segment-${seg.index}.wav`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 font-semibold hover:bg-indigo-100 shrink-0"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>WAV</span>
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </main>

          <ApiKeyModal
            isOpen={isApiModalOpen}
            onClose={() => setIsApiModalOpen(false)}
            onSave={handleSaveApiKeys}
            onDisconnect={handleDisconnectApiKey}
            hasKey={keyCount > 0}
            currentKeys={apiKeys}
            rememberKeys={rememberKeys}
          />

          <SettingsModal
            isOpen={isSettingsOpen}
            onClose={() => setIsSettingsOpen(false)}
            currentRpm={rpmLimit}
            onSave={setRpmLimit}
          />

          <DocumentScannerModal
            isOpen={isDocumentScannerOpen}
            onClose={() => setIsDocumentScannerOpen(false)}
            onExtract={handleDocumentExtract}
            getKeyForRequest={getKeyForUtilityRequest}
            hasKeys={hasAnyApiAccess}
            selectedLanguage={selectedLanguage}
            hasExistingText={hasCustomDraft}
            intelligenceModel={intelligenceModel}
          />

          <ModelModal
            isOpen={isModelsOpen}
            onClose={() => setIsModelsOpen(false)}
            currentTtsModel={ttsModel}
            currentIntelligenceModel={intelligenceModel}
            currentAllowFallback={allowModelFallback}
            onSave={(newTts, newIntel, newFallback) => {
              setTtsModel(newTts);
              setIntelligenceModel(newIntel);
              setAllowModelFallback(newFallback);
            }}
            getKeyForRequest={getKeyForUtilityRequest}
            hasKeys={hasAnyApiAccess}
          />

          <HistoryModal
            isOpen={isHistoryOpen}
            onClose={() => setIsHistoryOpen(false)}
            items={scriptHistory}
            onLoadItem={(item) => {
              updateEditorText(item.text, true);
              setSelectedVoice(item.voice);
              setSelectedLanguage(item.language);
              setInstruction(item.instruction);
            }}
            onDeleteItem={(id) =>
              setScriptHistory((prev) => prev.filter((item) => item.id !== id))
            }
            onClearAll={() => setScriptHistory([])}
          />

          <HelpModal
            isOpen={isHelpOpen}
            onClose={() => setIsHelpOpen(false)}
            onOpenApiModal={() => setIsApiModalOpen(true)}
          />
        </div>
      </div>
    </div>
  );
}
