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
  Radio,
  StopCircle,
  Clock,
  Pause,
  Save,
  Layers,
  FastForward,
  Settings,
  Users,
  FileText,
  Trash2,
  RotateCcw,
  History,
  HelpCircle,
  Sparkles,
  Cpu,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  FileEdit,
  Upload,
  Gauge,
  MoreHorizontal,
  Mic,
  ChevronRight,
  X,
} from 'lucide-react';
import {
  VoiceOption,
  PresetOption,
  TTSStatus,
  ScriptHistoryItem,
  SegmentSummary,
  PitchExpressionLevel,
} from './types';
import { VOICE_STYLE_CATEGORIES, VOICE_STYLE_PRESETS } from './data/voiceStyles';
import {
  generateSpeechFromText,
  detectSpeakers,
  directScriptEmotions,
  optimizeScriptText,
  EmotionIntensity,
  ScriptNumberLanguage,
  ScriptOptimizeTagMode,
  ScriptOptimizationResult,
  SpeakerSegment,
  DEFAULT_TTS_MODEL,
  DEFAULT_INTELLIGENCE_MODEL,
  getModelShortLabel,
  checkServerGeminiStatus,
} from './services/geminiService';
import { countEmotionTags, normalizeTagName, stripEmotionTags } from './data/emotionTags';
import VoiceSelector from './components/VoiceSelector';
import StylePresets, { SaveUserPromptInput } from './components/StylePresets';
import EmotionToolbar, { CustomEmotionTag } from './components/EmotionToolbar';
import EmotionTagViewer from './components/EmotionTagViewer';
import ScriptOptimizerPanel from './components/ScriptOptimizerPanel';
import LanguageSelector from './components/LanguageSelector';
import ApiKeyModal from './components/ApiKeyModal';
import SettingsModal from './components/SettingsModal';
import DocumentScannerModal from './components/DocumentScannerModal';
import HistoryModal from './components/HistoryModal';
import HelpModal from './components/HelpModal';
import ModelModal from './components/ModelModal';
import TapeDeckVisualizer from './components/TapeDeckVisualizer';
import StudioAudioPlayer from './components/StudioAudioPlayer';
import { useAudioWorker } from './hooks/useAudioWorker';
import { useKeyPool } from './hooks/useKeyPool';
import { createSilentWavUrl, createWavBlobFromChunks, pcmToWav } from './utils/audioUtils';
import { getCachedVoicePreview, setCachedVoicePreview } from './utils/previewCache';

const MAX_CHARS = 500000;
const CHUNK_SIZE = 3000;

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
  USER_PROMPTS: 'gemini_voice_studio_user_prompts',
  CUSTOM_TAGS: 'gemini_voice_studio_custom_tags',
  PITCH_EXPRESSION: 'gemini_voice_studio_pitch_expression',
};

const VOICES: VoiceOption[] = [
  {
    name: 'Puck',
    gender: 'Male',
    style: 'Upbeat & Playful',
    description: 'Great for storytelling and lively content.',
    sampleUrl: '/samples/voices/Puck.wav',
  },
  {
    name: 'Kore',
    gender: 'Female',
    style: 'Firm & Clear',
    description: 'Excellent for educational and instructional content.',
    sampleUrl: '/samples/voices/Kore.wav',
  },
  {
    name: 'Charon',
    gender: 'Male',
    style: 'Deep & Authoritative',
    description: 'Perfect for news, announcements, and serious topics.',
    sampleUrl: '/samples/voices/Charon.wav',
  },
  {
    name: 'Fenrir',
    gender: 'Male',
    style: 'Fast & Energetic',
    description: 'Ideal for gaming, hype, and high-energy narration.',
    sampleUrl: '/samples/voices/Fenrir.wav',
  },
  {
    name: 'Zephyr',
    gender: 'Female',
    style: 'Warm & Bright',
    description: 'Good for podcasts, blogs, and casual conversation.',
    sampleUrl: '/samples/voices/Zephyr.wav',
  },
  {
    name: 'Aoede',
    gender: 'Female',
    style: 'Breezy & Poetic',
    description: 'Smooth, articulate flow for audiobooks and essays.',
  },
  {
    name: 'Leda',
    gender: 'Female',
    style: 'Youthful & Crisp',
    description: 'Fresh, upbeat delivery for explainers and promos.',
  },
  {
    name: 'Orus',
    gender: 'Male',
    style: 'Steady & Documentary',
    description: 'Composed, grounded baritone for documentaries.',
  },
  {
    name: 'Sulafat',
    gender: 'Female',
    style: 'Warm & Conversational',
    description: 'Approachable host tone for interviews and guides.',
  },
  {
    name: 'Gacrux',
    gender: 'Female',
    style: 'Mature & Confident',
    description: 'Authoritative yet relaxed narrator presence.',
  },
  {
    name: 'Enceladus',
    gender: 'Male',
    style: 'Soft & Breathful',
    description: 'Gentle, intimate delivery for calm narration.',
  },
  {
    name: 'Achernar',
    gender: 'Female',
    style: 'Soft & Expressive',
    description: 'Polished studio voice with natural pacing.',
  },
];

const DEFAULT_TEXT =
  'Welcome to Tiwary Voice Studio. Type, paste, or import a document to turn any script into natural speech.\n\nChoose English, Hindi, or Hinglish from the language panel, preview each voice, or turn on Multi-Speaker Casting for dialogue.';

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
      return true;
    } catch {
      return true;
    }
  });

  // API Key State (managed via useKeyPool below once rpmLimit is initialized)
  const [hasServerKey, setHasServerKey] = useState<boolean>(false);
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

  // Active Key Tracking
  const [activeKeyIndex, setActiveKeyIndex] = useState<number | null>(null);

  const keyPoolStorageKeys = useMemo(
    () => ({
      API_KEYS: STORAGE_KEYS.API_KEYS,
      API_KEYS_SESSION: STORAGE_KEYS.API_KEYS_SESSION,
      REMEMBER_KEYS: STORAGE_KEYS.REMEMBER_KEYS,
    }),
    []
  );

  const {
    apiKeys,
    apiKeysRef,
    rememberKeys,
    activeKeyRef,
    saveApiKeys: handleSaveApiKeys,
    disconnectApiKeys: handleDisconnectApiKey,
    getBestKey,
    createKeyPoolController,
    getKeyProviderForUtility,
    skipActiveKey,
  } = useKeyPool({
    initialKeys: initialKeysInfo.keys,
    initialRemember: initialKeysInfo.remembered,
    rpmLimit,
    storageKeys: keyPoolStorageKeys,
    onActiveKeyIndexChange: setActiveKeyIndex,
  });

  const { workerRpc } = useAudioWorker();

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
  const [isDirectionExpanded, setIsDirectionExpanded] = useState<boolean>(false);
  const [isStylePanelOpen, setIsStylePanelOpen] = useState<boolean>(false);

  const [userPrompts, setUserPrompts] = useState<PresetOption[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.USER_PROMPTS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed
            .filter(
              (item) =>
                item &&
                typeof item.label === 'string' &&
                item.label.trim().length > 0 &&
                typeof item.prompt === 'string' &&
                item.prompt.trim().length > 0
            )
            .map((item) => ({
              id: typeof item.id === 'string' && item.id ? item.id : `usr-${Math.random().toString(36).slice(2, 9)}`,
              label: item.label.trim(),
              category: 'User Prompts' as const,
              tooltip:
                typeof item.tooltip === 'string' && item.tooltip.trim()
                  ? item.tooltip.trim()
                  : 'Custom saved prompt',
              prompt: item.prompt.trim(),
              isUser: true,
            }));
        }
      }
    } catch {
      // ignore storage errors
    }
    return [];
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
    return 'hinglish';
  });

  const [isMultiSpeaker, setIsMultiSpeaker] = useState(false);
  const [detectedSpeakers, setDetectedSpeakers] = useState<SpeakerSegment[]>([]);
  const [speakerVoiceMap, setSpeakerVoiceMap] = useState<Record<string, string>>({});
  const [speakersStaleNotice, setSpeakersStaleNotice] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [mobileTab, setMobileTab] = useState<'script' | 'voice' | 'style'>('script');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMobileMenuOpen]);

  // Emotion Direction & Pitch State
  const [emotionIntensity, setEmotionIntensity] = useState<EmotionIntensity>('expressive');
  const [pitchExpression, setPitchExpression] = useState<PitchExpressionLevel>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PITCH_EXPRESSION) as PitchExpressionLevel | null;
      if (saved && ['natural', 'expressive', 'dramatic'].includes(saved)) return saved;
    } catch {
      // ignore
    }
    return 'dramatic';
  });
  const [isTaggingEmotions, setIsTaggingEmotions] = useState(false);
  const [isTagView, setIsTagView] = useState(false);
  const [directorNote, setDirectorNote] = useState('');
  const [preEmotionDraft, setPreEmotionDraft] = useState<string | null>(null);

  // Script Optimization Director State
  const [isOptimizingScript, setIsOptimizingScript] = useState(false);
  const [optimizeTagMode, setOptimizeTagMode] = useState<ScriptOptimizeTagMode>('flexible');
  const [optimizeUseIpa, setOptimizeUseIpa] = useState(true);
  const [optimizeNumberLanguage, setOptimizeNumberLanguage] = useState<ScriptNumberLanguage>('english');
  const [optimizationResult, setOptimizationResult] = useState<ScriptOptimizationResult | null>(null);
  const [customEmotionTags, setCustomEmotionTags] = useState<CustomEmotionTag[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.CUSTOM_TAGS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed
            .filter((item) => item && typeof item.tag === 'string' && item.tag.trim().length > 0)
            .map((item) => ({
              tag: normalizeTagName(item.tag),
              hint: typeof item.hint === 'string' && item.hint.trim() ? item.hint.trim() : 'Custom saved cue',
            }))
            .filter((item) => item.tag.length > 0);
        }
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });
  const savedSelectionRef = useRef<Range | null>(null);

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
  const [stopPreviewToken, setStopPreviewToken] = useState(0);

  // Valid silent WAV URL for background playback keep-alive
  const [silentWavUrl, setSilentWavUrl] = useState<string>('');

  // Refs
  const audioRef = useRef<HTMLAudioElement>(null);
  const silentAudioRef = useRef<HTMLAudioElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const activeAudioSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextAudioStartTimeRef = useRef<number>(0);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const segmentUrlsRef = useRef<string[]>([]);
  const directorAbortRef = useRef<AbortController | null>(null);
  const optimizerAbortRef = useRef<AbortController | null>(null);
  const detectAbortRef = useRef<AbortController | null>(null);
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
      localStorage.setItem(STORAGE_KEYS.USER_PROMPTS, JSON.stringify(userPrompts));
    } catch {
      // ignore
    }
  }, [userPrompts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CUSTOM_TAGS, JSON.stringify(customEmotionTags));
    } catch {
      // ignore
    }
  }, [customEmotionTags]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PITCH_EXPRESSION, pitchExpression);
    } catch {
      // ignore
    }
  }, [pitchExpression]);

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

  // Abort any in-flight intelligence requests and revoke segment URLs on unmount only
  useEffect(() => {
    return () => {
      directorAbortRef.current?.abort();
      optimizerAbortRef.current?.abort();
      detectAbortRef.current?.abort();
      segmentUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      segmentUrlsRef.current = [];
    };
  }, []);

  // Revoke full-track audio URL on change/unmount
  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const stopLiveMonitorAudio = useCallback(() => {
    activeAudioSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {
        // ignore already-stopped nodes
      }
      try {
        src.disconnect();
      } catch {
        // ignore disconnect errors
      }
    });
    activeAudioSourcesRef.current.clear();
    nextAudioStartTimeRef.current = 0;
    analyserRef.current = null;
    setIsPreviewPaused(false);
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopLiveMonitorAudio();
    };
  }, [stopLiveMonitorAudio]);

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
    (nextText: string, clearUndo = false, preserveOptimization = false) => {
      const clamped = nextText.length > MAX_CHARS ? nextText.slice(0, MAX_CHARS) : nextText;
      if (nextText.length > MAX_CHARS) {
        setError(`Script trimmed to the maximum ${MAX_CHARS.toLocaleString()} characters.`);
      }
      if (editorRef.current && editorRef.current.innerText !== clamped) {
        editorRef.current.innerText = clamped;
      }
      setText(clamped);
      if (!preserveOptimization) {
        setOptimizationResult(null);
      }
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
      if (optimizationResult) {
        setOptimizationResult(null);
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

  // --- EMOTION DIRECTION HANDLERS ---
  const activeCharacterPreset = useMemo(() => {
    const trimmed = instruction.trim();
    if (!trimmed) return null;
    return (
      VOICE_STYLE_PRESETS.find((p) => p.prompt.trim() === trimmed) ||
      userPrompts.find((p) => p.prompt.trim() === trimmed) ||
      null
    );
  }, [instruction, userPrompts]);

  const activeCharacterLabel = activeCharacterPreset?.label || (instruction.trim() ? 'Custom Style' : 'Default Narrator');

  const saveEditorSelection = useCallback(() => {
    const el = editorRef.current;
    const sel = window.getSelection();
    if (!el || !sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (el.contains(range.commonAncestorContainer)) {
      savedSelectionRef.current = range.cloneRange();
    }
  }, []);

  const handleInsertEmotionTag = useCallback(
    (formattedTag: string) => {
      if (!formattedTag) return;

      // If user is currently in Tag Preview mode, append cleanly at end and switch to Edit mode
      if (isTagView) {
        const cur = text;
        const spacer = cur.length > 0 && !/\s$/.test(cur) ? ' ' : '';
        updateEditorText(`${cur}${spacer}${formattedTag} `, false);
        return;
      }

      const el = editorRef.current;
      if (!el) {
        updateEditorText(`${text}${text.length > 0 && !/\s$/.test(text) ? ' ' : ''}${formattedTag} `, false);
        return;
      }

      el.focus();
      const sel = window.getSelection();
      let range: Range | null = null;
      if (savedSelectionRef.current && el.contains(savedSelectionRef.current.commonAncestorContainer)) {
        range = savedSelectionRef.current.cloneRange();
      } else if (sel && sel.rangeCount > 0 && el.contains(sel.getRangeAt(0).commonAncestorContainer)) {
        range = sel.getRangeAt(0).cloneRange();
      }

      if (range && sel) {
        range.deleteContents();
        const beforeNode = range.startContainer.textContent?.slice(0, range.startOffset) || '';
        const needsLeadingSpace = beforeNode.length > 0 && !/\s$/.test(beforeNode);
        const insertStr = `${needsLeadingSpace ? ' ' : ''}${formattedTag} `;
        const textNode = document.createTextNode(insertStr);
        range.insertNode(textNode);
        range.setStartAfter(textNode);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
        savedSelectionRef.current = range.cloneRange();
      } else {
        const cur = el.innerText;
        const spacer = cur.length > 0 && !/\s$/.test(cur) ? ' ' : '';
        el.innerText = `${cur}${spacer}${formattedTag} `;
      }

      handleInput();
    },
    [isTagView, text, updateEditorText]
  );

  const handleCancelAutoTag = () => {
    directorAbortRef.current?.abort();
    directorAbortRef.current = null;
  };

  const handleAutoTagEmotions = async () => {
    const currentText = (editorRef.current?.innerText ?? text).trim();
    if (!currentText) {
      setError('Enter or import a script first before adding emotions.');
      return;
    }

    if (apiKeysRef.current.length === 0 && !hasServerKey) {
      setError('Connect a Google Gemini API key to auto-tag emotions.');
      setIsApiModalOpen(true);
      return;
    }

    directorAbortRef.current?.abort();
    const controller = new AbortController();
    directorAbortRef.current = controller;

    setIsTaggingEmotions(true);
    setError('');
    setDirectorNote('');

    try {
      const voiceInfo = VOICES.find((v) => v.name === selectedVoice);
      const poolController = createKeyPoolController(intelligenceModel);

      const result = await directScriptEmotions(
        {
          text: currentText,
          characterStyle: instruction.trim(),
          characterLabel: activeCharacterLabel,
          voiceName: selectedVoice,
          voiceStyle: voiceInfo?.style || '',
          language: selectedLanguage,
          intensity: emotionIntensity,
          model: intelligenceModel,
        },
        poolController,
        controller.signal
      );

      setPreEmotionDraft(currentText);
      setUndoDraft(null);
      updateEditorText(result.directedScript, false);
      setIsTagView(result.tagCount > 0);
      setDirectorNote(
        `${result.characterRead} (${result.tagCount} ${result.tagCount === 1 ? 'cue' : 'cues'})`
      );
    } catch (err: any) {
      if (err?.message === 'Generation cancelled.') {
        setDirectorNote('Emotion directing cancelled.');
      } else {
        setError(err?.message || 'Failed to add emotion tags.');
      }
    } finally {
      if (directorAbortRef.current === controller) {
        directorAbortRef.current = null;
      }
      setIsTaggingEmotions(false);
    }
  };

  const handleCancelOptimize = () => {
    optimizerAbortRef.current?.abort();
    optimizerAbortRef.current = null;
  };

  const handleOptimizeScript = async () => {
    const currentText = (editorRef.current?.innerText ?? text).trim();
    if (!currentText) {
      setError('Enter or import a script first before optimizing.');
      return;
    }

    if (apiKeysRef.current.length === 0 && !hasServerKey) {
      setError('Connect a Google Gemini API key to optimize scripts.');
      setIsApiModalOpen(true);
      return;
    }

    optimizerAbortRef.current?.abort();
    const controller = new AbortController();
    optimizerAbortRef.current = controller;

    setIsOptimizingScript(true);
    setError('');
    setDirectorNote('');

    try {
      const voiceInfo = VOICES.find((v) => v.name === selectedVoice);
      const poolController = createKeyPoolController(intelligenceModel);
      const result = await optimizeScriptText(
        {
          text: currentText,
          tagMode: optimizeTagMode,
          useIpa: optimizeUseIpa,
          numberLanguage: optimizeNumberLanguage,
          intensity: emotionIntensity,
          language: selectedLanguage,
          characterLabel: activeCharacterLabel,
          characterStyle: instruction.trim(),
          voiceName: selectedVoice,
          voiceStyle: voiceInfo?.style || '',
          model: intelligenceModel,
        },
        poolController,
        controller.signal
      );

      setOptimizationResult(result);
      setPreEmotionDraft(null);
      setUndoDraft(null);
      updateEditorText(result.voTtsFinal, false, true);
      setIsTagView(countEmotionTags(result.voTtsFinal) > 0);
    } catch (err: any) {
      if (err?.message !== 'Generation cancelled.') {
        setError(err?.message || 'Failed to optimize script.');
      }
    } finally {
      if (optimizerAbortRef.current === controller) {
        optimizerAbortRef.current = null;
      }
      setIsOptimizingScript(false);
    }
  };

  const handleRestoreOptimizedOriginal = () => {
    if (!optimizationResult) return;
    const original = optimizationResult.voOriginal;
    updateEditorText(original, false);
    setOptimizationResult(null);
    if (countEmotionTags(original) === 0) {
      setIsTagView(false);
    }
  };

  const handleUndoDirector = () => {
    if (preEmotionDraft !== null) {
      updateEditorText(preEmotionDraft, false);
      setPreEmotionDraft(null);
      setDirectorNote('');
      if (countEmotionTags(preEmotionDraft) === 0) {
        setIsTagView(false);
      }
    }
  };

  const handleStripEmotionTags = () => {
    const stripped = stripEmotionTags(text);
    setUndoDraft(text);
    setPreEmotionDraft(null);
    setDirectorNote('');
    setIsTagView(false);
    updateEditorText(stripped, false);
  };

  const handleRemoveTagAt = (start: number, end: number) => {
    const before = text.slice(0, start);
    const after = text.slice(end);
    let next = '';
    if (/[ \t]$/.test(before) && /^[ \t]/.test(after)) {
      next = `${before.slice(0, -1)}${after}`;
    } else if (/^[\s]*[.,!?;:]/.test(after)) {
      next = `${before.replace(/[ \t]+$/, '')}${after}`;
    } else {
      next = `${before}${after}`;
    }
    const cleaned = next.replace(/[ \t]{2,}/g, ' ');
    updateEditorText(cleaned, false);
    if (countEmotionTags(cleaned) === 0) {
      setIsTagView(false);
    }
  };

  const handleSkipKey = () => {
    const currentIdx = skipActiveKey();
    if (!currentIdx) return;
    setProgressMessage(`Skipping Key ${currentIdx}/${apiKeysRef.current.length}... switching...`);
  };

  // --- DOWNLOAD LOGIC (Zero-copy Blob creation) ---
  const handleDownload = () => {
    if (audioUrl && status === TTSStatus.SUCCESS) {
      const link = document.createElement('a');
      link.href = audioUrl;
      link.download = `tiwary-speech-${Date.now()}.wav`;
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
      link.download = `tiwary-speech-partial-${processedChunks}-segments.wav`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError('Failed to create WAV file.');
    }
  };

  // --- VOICE PREVIEW LOGIC (Static Repo WAV first -> LocalStorage -> Live Gemini fallback) ---
  const handleVoicePreview = async (voiceName: string): Promise<string> => {
    const voiceData = VOICES.find((v) => v.name === voiceName);
    const staticSampleUrl = voiceData?.sampleUrl || `/samples/voices/${encodeURIComponent(voiceName)}.wav`;

    try {
      const staticRes = await fetch(staticSampleUrl, { cache: 'force-cache' });
      const contentType = (staticRes.headers.get('content-type') || '').toLowerCase();
      if (staticRes.ok && (contentType.includes('audio') || contentType.includes('octet-stream'))) {
        const buffer = await staticRes.arrayBuffer();
        const header = new Uint8Array(buffer.slice(0, 4));
        // Verify RIFF/WAVE magic bytes so Vite SPA index.html fallback is never mistaken for WAV
        if (header[0] === 0x52 && header[1] === 0x49 && header[2] === 0x46 && header[3] === 0x46) {
          const blob = new Blob([buffer], { type: 'audio/wav' });
          return URL.createObjectURL(blob);
        }
      }
    } catch {
      // Fall through cleanly to cache or live Gemini synthesis
    }

    const cacheKey = `preview_sample_v2_${ttsModel}_${voiceName}`;
    // Clean up legacy localStorage audio preview entries if present
    try {
      localStorage.removeItem(`preview_sample_${ttsModel}_${voiceName}`);
      localStorage.removeItem(cacheKey);
    } catch {
      // ignore storage access issues
    }

    const cachedWavBuffer = await getCachedVoicePreview(cacheKey);
    if (cachedWavBuffer) {
      const blob = new Blob([cachedWavBuffer], { type: 'audio/wav' });
      return URL.createObjectURL(blob);
    }

    if (apiKeysRef.current.length === 0 && !hasServerKey) {
      setError('Connect a Google Gemini API key to preview voices.');
      setIsApiModalOpen(true);
      throw new Error('Connect an API key first to generate voice previews.');
    }

    const article = /^[aeiou]/i.test(voiceData?.style || '') ? 'an' : 'a';
    const sampleText = `Hello! I am ${voiceName}. I have ${article} ${voiceData?.style.toLowerCase()} voice.`;

    const base64Audio = await generateSpeechFromText(
      {
        text: sampleText,
        instruction: 'Speak naturally and clearly.',
        voice: voiceName,
        language: 'en',
        model: ttsModel,
        allowFallback: allowModelFallback,
      },
      apiKeysRef.current.length > 0 ? createKeyPoolController(ttsModel) : ''
    );

    const binaryString = atob(base64Audio);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    const wavBuffer = pcmToWav(bytes.buffer as ArrayBuffer);

    await setCachedVoicePreview(cacheKey, wavBuffer);

    const blob = new Blob([wavBuffer], { type: 'audio/wav' });
    return URL.createObjectURL(blob);
  };

  // --- LIVE PREVIEW AUDIO CONTEXT ---
  const initAudioContext = () => {
    stopLiveMonitorAudio();
    if (!livePreview) return;
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      audioContextRef.current = new AudioContextClass();

      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.smoothingTimeConstant = 0.8;
      analyserRef.current.fftSize = 256;
      analyserRef.current.connect(audioContextRef.current.destination);

      nextAudioStartTimeRef.current = audioContextRef.current.currentTime;
      if (audioContextRef.current.state === 'suspended') {
        audioContextRef.current.resume().catch(() => {});
      }
      setIsPreviewPaused(false);
    } catch (e) {
      console.warn('Web Audio API error:', e);
    }
  };

  const playChunkLive = async (float32Data: Float32Array) => {
    if (!audioContextRef.current || !livePreview || !analyserRef.current) return;
    if (statusRef.current !== TTSStatus.GENERATING) return;
    try {
      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended' && !isPreviewPausedRef.current) {
        await ctx.resume().catch(() => {});
      }
      if (statusRef.current !== TTSStatus.GENERATING || audioContextRef.current !== ctx) return;

      const buffer = ctx.createBuffer(1, float32Data.length, 24000);
      buffer.getChannelData(0).set(float32Data);

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(analyserRef.current);
      activeAudioSourcesRef.current.add(source);
      source.onended = () => {
        activeAudioSourcesRef.current.delete(source);
        try {
          source.disconnect();
        } catch {
          // ignore
        }
      };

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
      artist: 'Tiwary Voice Studio',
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
  const handleCancelDetectSpeakers = () => {
    detectAbortRef.current?.abort();
    detectAbortRef.current = null;
  };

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

    detectAbortRef.current?.abort();
    const controller = new AbortController();
    detectAbortRef.current = controller;

    setIsDetecting(true);
    setError('');
    setSpeakersStaleNotice(false);

    try {
      const poolController = createKeyPoolController(intelligenceModel);
      const segments = await detectSpeakers(
        currentText,
        apiKeysRef.current.length > 0 ? poolController : '',
        controller.signal,
        intelligenceModel
      );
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
      if (err?.message !== 'Generation cancelled.') {
        setError(err?.message || 'Failed to detect speakers.');
      }
      return null;
    } finally {
      if (detectAbortRef.current === controller) {
        detectAbortRef.current = null;
      }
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

    stopLiveMonitorAudio();
    stopSilentAudio();
    if ('mediaSession' in navigator) {
      navigator.mediaSession.playbackState = 'none';
    }
    setStatus(TTSStatus.IDLE);
    setProgressMessage('Stopped.');
    setCurrentSegmentPreview('');
    setActiveKeyIndex(null);
    activeKeyRef.current = null;
  }, [stopLiveMonitorAudio, stopSilentAudio]);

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

    // Stop any voice audition, finished player, or prior live monitor audio before starting
    setStopPreviewToken((t) => t + 1);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    stopLiveMonitorAudio();

    // If Multi-Speaker mode is on and text was edited or speakers aren't detected yet, auto-detect now so stale text is never read
    let activeSegments = detectedSpeakers;
    if (isMultiSpeaker && (activeSegments.length === 0 || speakersStaleNotice)) {
      const freshSegments = await handleDetectSpeakers();
      if (!freshSegments || freshSegments.length === 0) return;
      activeSegments = freshSegments;
    }

    // Clean previous URLs and buffers (explicitly revoking tracked segment blob URLs)
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    segmentUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    segmentUrlsRef.current = [];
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
        artist: 'Tiwary Voice Studio',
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

      const keyPoolController = createKeyPoolController(ttsModel);

      const builtSegments: SegmentSummary[] = [];

      for (let i = 0; i < generationChunks.length; i++) {
        if (controller.signal.aborted) throw new Error('Generation cancelled.');

        let bestKeyData = getBestKey(ttsModel);

        // Only pause here when all keys are temporarily busy under the RPM window
        // (daily quota / invalid states are handled directly by generateSpeechFromText so fallback models can run)
        while (
          bestKeyData &&
          bestKeyData.waitTime > 0 &&
          bestKeyData.reason === 'rpm' &&
          bestKeyData.waitTime <= 120000
        ) {
          if (controller.signal.aborted) throw new Error('Generation cancelled.');

          const waitSeconds = Math.ceil(bestKeyData.waitTime / 1000);
          const keyIndex = bestKeyData.index + 1;

          setProgressMessage(
            `All ${apiKeysRef.current.length} keys busy (RPM Limit: ${rpmLimit}). Cooling down: ${waitSeconds}s... (Key ${keyIndex})`
          );

          await new Promise((r) => setTimeout(r, 250));
          bestKeyData = getBestKey(ttsModel);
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
            pitchExpression,
            pronunciationHints: optimizationResult?.pronunciationMap || [],
          },
          keyPoolController,
          (statusMsg) => {
            if (
              statusMsg.includes('limit') ||
              statusMsg.includes('quota') ||
              statusMsg.includes('busy') ||
              statusMsg.includes('rejected') ||
              statusMsg.includes('exhausted') ||
              statusMsg.includes('cooling') ||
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
        segmentUrlsRef.current.push(segUrl);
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

      // Immediately cut off any queued Web Audio live monitor buffers before showing finished deck
      stopLiveMonitorAudio();
      stopSilentAudio();
      if ('mediaSession' in navigator) {
        navigator.mediaSession.playbackState = 'none';
      }

      setAudioUrl(url);
      setStatus(TTSStatus.SUCCESS);
      setProgressMessage('');
      setCurrentSegmentPreview('');
      setActiveKeyIndex(null);
      activeKeyRef.current = null;
    } catch (err: any) {
      stopLiveMonitorAudio();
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
  const emotionTagCount = useMemo(() => countEmotionTags(text), [text]);
  const spokenTextForStats = useMemo(() => stripEmotionTags(text), [text]);
  const wordCount = spokenTextForStats.trim() ? spokenTextForStats.trim().split(/\s+/).length : 0;
  const estSeconds = Math.max(0, Math.round(wordCount / 2.4));
  const estMinutes = Math.floor(estSeconds / 60);
  const estRemSeconds = estSeconds % 60;
  const estDurationLabel =
    wordCount === 0 ? '0s' : estMinutes > 0 ? `~${estMinutes}m ${estRemSeconds}s` : `~${estSeconds}s`;

  const hasCustomDraft = text.trim().length > 0 && text.trim() !== DEFAULT_TEXT.trim();

  const activeStylePreset = useMemo(() => {
    const trimmed = instruction.trim();
    if (!trimmed) return null;
    return (
      [...VOICE_STYLE_PRESETS, ...userPrompts].find((p) => p.prompt.trim() === trimmed) || null
    );
  }, [instruction, userPrompts]);

  return (
    <div className={isDarkMode ? 'dark' : ''}>
      <audio ref={silentAudioRef} id="background-audio" loop playsInline src={silentWavUrl || undefined} />

      <div className="h-dvh overflow-hidden w-full max-w-full overflow-x-hidden flex flex-col booth-surface text-[var(--studio-ink)] transition-colors duration-200">
        {/* Top Studio Bar: ultra-clean compact mobile app bar, full macOS toolbar on desktop */}
        <header className="relative z-30 w-full px-3 sm:px-5 py-2 sm:py-2.5 border-b border-[var(--studio-rule)] bg-[var(--studio-paper)]/95 backdrop-blur-md flex items-center justify-between gap-2 sm:gap-4 shrink-0">
          {/* Zone 1: Brand icon + concise wordmark */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-8 h-8 rounded-xl studio-primary-cta flex items-center justify-center shrink-0">
              <Radio className="w-4 h-4" />
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="text-[15px] sm:text-lg font-semibold tracking-tight text-[var(--studio-ink)] whitespace-nowrap truncate">
                <span className="hidden sm:inline">Tiwary </span>Voice Studio
              </h1>
              <span
                aria-hidden="true"
                className={`hidden sm:inline-block w-2 h-2 rounded-full shrink-0 transition-all duration-300 ${
                  isGenerating
                    ? 'bg-[var(--studio-tally)] shadow-[0_0_8px_rgba(229,72,77,0.85)]'
                    : status === TTSStatus.SUCCESS
                    ? 'bg-[var(--studio-ready)]'
                    : 'bg-[var(--studio-btn-border)]'
                }`}
                title={isGenerating ? 'Recording live' : status === TTSStatus.SUCCESS ? 'Audio ready' : 'Standby'}
              />
            </div>
          </div>

          {/* Zone 2: Tactile bordered toolbar buttons with icons */}
          <nav
            aria-label="Studio tools"
            className="hidden md:flex items-center gap-2 shrink-0"
          >
            <button
              type="button"
              onClick={() => setIsModelsOpen(true)}
              aria-label="Choose Google AI models"
              title={`Speech: ${ttsModel} · OCR: ${intelligenceModel}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-semibold bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)] shadow-xs transition-all active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              <Cpu className="w-3.5 h-3.5 text-[var(--studio-accent-text)]" />
              <span>Models</span>
              <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-md bg-[var(--studio-well)] text-[var(--studio-ink-muted)]">
                {getModelShortLabel(ttsModel)}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setIsHistoryOpen(true)}
              aria-label="Open recent scripts"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-semibold bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)] shadow-xs transition-all active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              <History className="w-3.5 h-3.5 text-[var(--studio-ink-muted)]" />
              <span>History</span>
            </button>
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              aria-label="Settings and RPM limits"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-semibold bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)] shadow-xs transition-all active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              <Settings className="w-3.5 h-3.5 text-[var(--studio-ink-muted)]" />
              <span>Settings</span>
            </button>
            <button
              type="button"
              onClick={() => setIsHelpOpen(true)}
              aria-label="How this app works"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-semibold bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)] shadow-xs transition-all active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              <HelpCircle className="w-3.5 h-3.5 text-[var(--studio-ink-muted)]" />
              <span>Guide</span>
            </button>
          </nav>

          {/* Zone 3: API key button + theme toggle + mobile More menu */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsApiModalOpen(true)}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 min-h-[36px] rounded-xl text-xs font-semibold shadow-xs transition-all active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--studio-accent)] ${
                hasAnyApiAccess
                  ? 'border border-[var(--studio-ready)]/40 bg-[var(--studio-ready-soft)] text-[var(--studio-ready)] hover:bg-[var(--studio-ready)]/18'
                  : 'bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] text-white border border-transparent'
              }`}
            >
              {keyCount > 0 ? (
                keyCount > 1 ? (
                  <Layers className="w-3.5 h-3.5" />
                ) : (
                  <Check className="w-3.5 h-3.5" />
                )
              ) : hasServerKey ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Key className="w-3.5 h-3.5" />
              )}
              <span>
                {keyCount > 0
                  ? isRateLimit
                    ? 'Add Keys'
                    : `${keyCount} Key${keyCount > 1 ? 's' : ''}`
                  : hasServerKey
                  ? 'Ready'
                  : 'API'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsDarkMode(!isDarkMode)}
              aria-label={isDarkMode ? 'Switch to Studio Daylight light mode' : 'Switch to Pro Obsidian dark mode'}
              title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)] shadow-xs transition-all active:scale-[0.98] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--studio-accent)]"
            >
              {isDarkMode ? <Sun className="w-4 h-4 text-[var(--studio-brass)]" /> : <Moon className="w-4 h-4 text-[var(--studio-accent-text)]" />}
            </button>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open studio tools menu"
              aria-haspopup="dialog"
              aria-expanded={isMobileMenuOpen}
              className="flex md:hidden p-2 min-w-[36px] min-h-[36px] items-center justify-center rounded-xl bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)] shadow-xs transition-all active:scale-[0.98] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--studio-accent)]"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Main Viewport-Constrained Studio Workspace: Edge-to-edge native tabs on Mobile, 2-Column 1→2→3 on Desktop */}
        <main className="flex-1 w-full max-w-[1600px] mx-auto px-0 pt-0 pb-0 lg:px-4 lg:pt-3 lg:pb-3 flex flex-col lg:grid lg:grid-cols-[292px_minmax(0,1fr)] gap-0 lg:gap-3 min-h-0 overflow-hidden">
          {/* Left Studio Rail / Mobile Voice Tab */}
          <aside
            className={`${
              mobileTab === 'voice' ? 'flex' : 'hidden'
            } lg:flex flex-col flex-1 lg:flex-none lg:h-full min-h-0 overflow-hidden bg-[var(--studio-paper)] lg:studio-card lg:rounded-2xl`}
          >
            {/* Step 1: Voice Cast (scrollable inside rail & full-height on mobile Voice tab) */}
            <div className="p-3.5 flex flex-col flex-1 min-h-0">
              <VoiceSelector
                voices={VOICES}
                selectedVoice={selectedVoice}
                onSelect={setSelectedVoice}
                disabled={isGenerating}
                onPlayPreview={handleVoicePreview}
                stopSignal={stopPreviewToken}
                onAuditionStart={() => {
                  stopLiveMonitorAudio();
                  if (audioRef.current && !audioRef.current.paused) {
                    audioRef.current.pause();
                  }
                }}
              />
            </div>

            {/* Language Selector */}
            <div className="px-3.5 py-3 border-t border-[var(--studio-rule)] shrink-0">
              <LanguageSelector
                selectedLanguage={selectedLanguage}
                onSelect={setSelectedLanguage}
                disabled={isGenerating}
              />
            </div>

            {/* Multi-Speaker Casting */}
            <div className="px-3.5 py-2.5 border-t border-[var(--studio-rule)] space-y-2.5 shrink-0 max-h-[36dvh] lg:max-h-[220px] overflow-y-auto custom-scrollbar">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-6 h-6 rounded-lg bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)] flex items-center justify-center shrink-0">
                    <Users className="w-3.5 h-3.5" />
                  </div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--studio-ink-muted)] font-mono truncate">
                    Multi-Speaker
                  </h2>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isMultiSpeaker}
                  aria-label="Toggle Multi-Speaker Casting"
                  onClick={() => setIsMultiSpeaker(!isMultiSpeaker)}
                  disabled={isGenerating}
                  className="min-w-[44px] min-h-[28px] inline-flex items-center justify-end focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--studio-accent)] rounded-lg"
                >
                  <span
                    className={`relative inline-flex h-5.5 w-10 items-center rounded-full transition-colors ${
                      isMultiSpeaker
                        ? 'bg-[var(--studio-accent)]'
                        : 'bg-[var(--studio-btn-border)]'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                        isMultiSpeaker ? 'translate-x-5' : 'translate-x-0.5'
                      }`}
                    />
                  </span>
                </button>
              </div>

              {isMultiSpeaker && (
                <div className="pt-2 border-t border-[var(--studio-rule-soft)] space-y-2.5">
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => (isDetecting ? handleCancelDetectSpeakers() : handleDetectSpeakers())}
                      disabled={isGenerating}
                      className="flex-1 min-h-[34px] flex items-center justify-center gap-1.5 bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] text-white text-xs font-semibold py-1.5 px-2.5 rounded-xl shadow-xs transition-all active:scale-[0.98] disabled:opacity-50"
                    >
                      {isDetecting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Wand2 className="w-3.5 h-3.5" />
                      )}
                      <span>{isDetecting ? 'Cancel' : 'Detect Speakers'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateEditorText(DIALOGUE_SAMPLE, false)}
                      disabled={isGenerating || isDetecting}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] hover:bg-[var(--studio-btn-hover)] text-xs font-semibold text-[var(--studio-ink)] rounded-xl shadow-xs transition-all active:scale-[0.98] whitespace-nowrap"
                      title="Load a sample multi-speaker dialogue script"
                    >
                      <FileText className="w-3.5 h-3.5 text-[var(--studio-ink-muted)]" />
                      <span>Sample</span>
                    </button>
                  </div>

                  {speakersStaleNotice && (
                    <p className="text-[11px] text-[var(--studio-brass)] bg-[var(--studio-brass)]/10 border border-[var(--studio-brass)]/25 rounded-lg px-2 py-1.5">
                      Script changed — detect speakers again before recording.
                    </p>
                  )}

                  {detectedSpeakers.length > 0 && (
                    <div className="space-y-1.5">
                      {(Array.from(new Set(detectedSpeakers.map((s) => s.speaker))) as string[]).map(
                        (speaker) => (
                          <div
                            key={speaker}
                            className="flex items-center justify-between gap-2 p-1.5 rounded-xl bg-[var(--studio-well)] border border-[var(--studio-rule)]"
                          >
                            <span
                              className="text-xs font-semibold text-[var(--studio-ink)] truncate w-1/2 pl-1"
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
                              className="w-1/2 min-h-[30px] bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] rounded-lg text-xs font-semibold px-1.5 py-0.5 focus:outline-none focus:ring-2 focus:ring-[var(--studio-accent)]/35 text-[var(--studio-ink)]"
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

            {/* Quiet studio spec footer */}
            <div className="px-3.5 py-2 border-t border-[var(--studio-rule)] bg-[var(--studio-well)]/45 flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-[var(--studio-ink-muted)] shrink-0">
              <span className="inline-flex items-center gap-1">
                <Gauge className="w-3 h-3" />
                <span>{rpmLimit} RPM/key</span>
              </span>
              <span className="inline-flex items-center gap-1 truncate">
                <Cpu className="w-3 h-3 shrink-0" />
                <span className="truncate">{getModelShortLabel(intelligenceModel)}</span>
              </span>
            </div>
          </aside>

          {/* Right Primary Workspace: Step 2 (Style Tab on Mobile / Collapsible Bar on Desktop) + Step 3 (Script Tab) */}
          <div
            className={`${
              mobileTab === 'voice' ? 'hidden' : 'flex'
            } lg:flex flex-col flex-1 gap-2.5 lg:gap-3 min-w-0 min-h-0 lg:h-full overflow-hidden`}
          >
            {/* Step 2: Delivery Style & Direction — Full view on mobile Style tab, calm summary bar on desktop */}
            <section
              aria-label="Voice Direction and Delivery Style"
              className={`${
                mobileTab === 'style' ? 'flex flex-1 min-h-0' : 'hidden'
              } lg:flex lg:flex-none lg:shrink-0 flex-col bg-[var(--studio-paper)] lg:studio-card lg:rounded-2xl overflow-hidden`}
            >
              <div className="px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsStylePanelOpen((prev) => !prev)}
                  aria-expanded={isStylePanelOpen}
                  className="hidden lg:flex items-center gap-2.5 min-w-0 flex-1 text-left group rounded-lg overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--studio-accent)]"
                >
                  <div className="w-7 h-7 rounded-lg bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)] flex items-center justify-center shrink-0">
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 flex-1 overflow-hidden">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[var(--studio-ink-muted)] font-mono shrink-0">
                        2 · Delivery Style
                      </span>
                      <span className="text-xs font-semibold text-[var(--studio-ink)] truncate">
                        {activeStylePreset
                          ? `${activeStylePreset.category} · ${activeStylePreset.label}`
                          : instruction.trim()
                          ? 'Custom Direction'
                          : 'Default Natural'}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--studio-ink-muted)] truncate">
                      {activeStylePreset
                        ? activeStylePreset.tooltip
                        : instruction.trim()
                        ? instruction.trim()
                        : 'Click Choose Style to pick a persona (Poet, Shayar, Singer, Cinema, Ads & more)'}
                    </p>
                  </div>
                </button>

                {/* Mobile Style View Header */}
                <div className="flex lg:hidden items-center gap-2.5 min-w-0 flex-1">
                  <div className="w-7 h-7 rounded-lg bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)] flex items-center justify-center shrink-0">
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--studio-ink-muted)] font-mono truncate">
                      2 · Delivery Style
                    </p>
                    <p className="text-xs font-semibold text-[var(--studio-ink)] truncate">
                      {activeStylePreset
                        ? `${activeStylePreset.category} · ${activeStylePreset.label}`
                        : instruction.trim()
                        ? 'Custom Direction'
                        : 'Default Natural'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {instruction.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={() => setInstruction('')}
                      disabled={isGenerating}
                      title="Reset delivery style to default"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] rounded-xl text-xs font-semibold bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-tally)] hover:border-[var(--studio-tally)]/40 hover:bg-[var(--studio-tally)]/5 shadow-xs transition-all"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setIsStylePanelOpen((prev) => !prev)}
                    aria-expanded={isStylePanelOpen}
                    className={`hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-xl text-xs font-semibold border shadow-xs transition-all active:scale-[0.98] whitespace-nowrap ${
                      isStylePanelOpen
                        ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-white'
                        : 'bg-[var(--studio-btn)] border-[var(--studio-btn-border)] text-[var(--studio-ink)] hover:border-[var(--studio-accent)]/60 hover:bg-[var(--studio-accent-soft)]'
                    }`}
                  >
                    <span>{isStylePanelOpen ? 'Done' : 'Choose Style'}</span>
                    {isStylePanelOpen ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <div
                className={`${
                  mobileTab === 'style' ? 'flex flex-col flex-1 min-h-0' : 'hidden'
                } ${
                  isStylePanelOpen ? 'lg:block' : 'lg:hidden'
                } px-3 sm:px-4 pb-3.5 pt-3 border-t border-[var(--studio-rule)] space-y-3 lg:max-h-[44vh] overflow-y-auto custom-scrollbar`}
              >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="style-direction-input"
                        className="text-xs font-semibold text-[var(--studio-ink)]"
                      >
                        Custom Direction Prompt
                      </label>
                      {(instruction.length > 60 || instruction.includes('\n')) && (
                        <button
                          type="button"
                          onClick={() => setIsDirectionExpanded((prev) => !prev)}
                          aria-expanded={isDirectionExpanded}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)] transition-colors"
                        >
                          <span>{isDirectionExpanded ? 'Collapse' : 'Expand Prompt'}</span>
                          {isDirectionExpanded ? (
                            <ChevronUp className="w-3 h-3" />
                          ) : (
                            <ChevronDown className="w-3 h-3" />
                          )}
                        </button>
                      )}
                    </div>
                    <textarea
                      id="style-direction-input"
                      rows={isDirectionExpanded ? 6 : 2}
                      value={instruction}
                      onChange={(e) => setInstruction(e.target.value)}
                      placeholder="Write custom voice direction (e.g. 'Warm documentary host, unhurried pauses...')"
                      disabled={isGenerating}
                      className="w-full min-h-[52px] rounded-xl bg-[var(--studio-well)] border border-[var(--studio-rule)] px-3 py-2 text-xs sm:text-sm text-[var(--studio-ink)] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[var(--studio-accent)]/35 focus:border-[var(--studio-accent)] placeholder:text-[var(--studio-ink-muted)] custom-scrollbar resize-y"
                    />
                  </div>

                  {/* Connected Category Tabs + Preset Buttons */}
                  <StylePresets
                    categories={VOICE_STYLE_CATEGORIES}
                    presets={VOICE_STYLE_PRESETS}
                    userPresets={userPrompts}
                    selectedInstruction={instruction}
                    onSelect={setInstruction}
                    onSaveUserPreset={(input: SaveUserPromptInput) => {
                      const savedId =
                        input.id || `usr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
                      const entry: PresetOption = {
                        id: savedId,
                        label: input.label,
                        category: 'User Prompts',
                        tooltip: input.tooltip,
                        prompt: input.prompt,
                        isUser: true,
                      };
                      setUserPrompts((prev) =>
                        input.id
                          ? prev.map((p) => (p.id === input.id ? entry : p))
                          : [entry, ...prev]
                      );
                      setInstruction(entry.prompt);
                    }}
                    onDeleteUserPreset={(id: string) => {
                      setUserPrompts((prev) => prev.filter((p) => p.id !== id));
                    }}
                    disabled={isGenerating}
                  />
              </div>
            </section>

            {/* Step 3: Script & Performance Cues (expands to fill remaining viewport height) */}
            <section
              aria-label="Script Editor"
              className={`${
                mobileTab === 'script' ? 'flex flex-1 min-h-0' : 'hidden'
              } lg:flex lg:flex-1 lg:min-h-0 flex-col bg-[var(--studio-paper)] lg:studio-card lg:rounded-2xl overflow-hidden`}
            >
              {/* Mobile Quick Context Strip: clean borderless tonal pills to switch Voice or Style */}
              <div className="grid lg:hidden grid-cols-2 gap-1.5 px-2.5 py-2 border-b border-[var(--studio-rule-soft)] bg-[var(--studio-paper)] shrink-0">
                <button
                  type="button"
                  onClick={() => setMobileTab('voice')}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-xl bg-[var(--studio-well)] text-left min-w-0 active:scale-[0.98] transition-all"
                >
                  <Mic className="w-3.5 h-3.5 text-[var(--studio-accent-text)] shrink-0" />
                  <span className="flex-1 min-w-0 truncate text-xs font-semibold text-[var(--studio-ink)]">
                    {selectedVoice}{' '}
                    <span className="font-normal text-[var(--studio-ink-muted)]">
                      · {selectedLanguage === 'hi' ? 'HI' : selectedLanguage === 'hinglish' ? 'Hinglish' : 'EN'}
                    </span>
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-[var(--studio-ink-muted)] shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => setMobileTab('style')}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-xl bg-[var(--studio-well)] text-left min-w-0 active:scale-[0.98] transition-all"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--studio-accent-text)] shrink-0" />
                  <span className="flex-1 min-w-0 truncate text-xs font-semibold text-[var(--studio-ink)]">
                    {activeStylePreset
                      ? activeStylePreset.label
                      : instruction.trim()
                      ? 'Custom Style'
                      : 'Default Style'}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-[var(--studio-ink-muted)] shrink-0" />
                </button>
              </div>

              {/* Script Header Bar — desktop only (reclaims ~48px on mobile & eliminates duplicate count) */}
              <div className="hidden lg:flex px-4 py-2 border-b border-[var(--studio-rule)] bg-[var(--studio-paper)] items-center justify-between gap-2 shrink-0 min-w-0">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <div className="w-7 h-7 rounded-lg bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)] flex items-center justify-center shrink-0">
                    <FileEdit className="w-3.5 h-3.5" />
                  </div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--studio-ink-muted)] font-mono shrink-0">
                    3 · Script
                  </h2>
                </div>

                <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsDocumentScannerOpen(true)}
                    disabled={isGenerating}
                    className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 min-h-[32px] rounded-xl text-xs font-semibold bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-[var(--studio-ink)] hover:border-[var(--studio-accent)]/60 hover:bg-[var(--studio-accent-soft)] shadow-xs transition-all active:scale-[0.98] disabled:opacity-50 whitespace-nowrap"
                    title="Import text from PDF, DOCX, TXT, MD, or Image"
                  >
                    <Upload className="w-3.5 h-3.5 text-[var(--studio-accent-text)] shrink-0" />
                    <span>Import</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => updateEditorText(DEFAULT_TEXT, true)}
                    disabled={isGenerating}
                    className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 min-h-[32px] rounded-xl text-xs font-semibold bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)] shadow-xs transition-all active:scale-[0.98] disabled:opacity-50 whitespace-nowrap"
                    title="Load starter sample script"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[var(--studio-brass)] shrink-0" />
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
                      title="Clear script text"
                      className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 min-h-[32px] rounded-xl text-xs font-semibold bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-tally)] hover:border-[var(--studio-tally)]/40 hover:bg-[var(--studio-tally)]/10 shadow-xs transition-all active:scale-[0.98] disabled:opacity-50 whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5 shrink-0" />
                      <span className="hidden sm:inline">Clear</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Undo banner */}
              {undoDraft !== null && (
                <div className="bg-[var(--studio-brass)]/10 border-b border-[var(--studio-brass)]/25 px-4 py-2 flex items-center justify-between gap-3 text-xs shrink-0">
                  <span className="text-[var(--studio-ink)] font-semibold">
                    Previous draft replaced. Want it back?
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleUndoImport}
                      className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[28px] rounded-lg bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-xs font-semibold text-[var(--studio-accent-text)] hover:bg-[var(--studio-accent-soft)]"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Undo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setUndoDraft(null)}
                      className="px-2 py-1 min-h-[28px] rounded-lg text-xs font-semibold text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              )}

              {/* Calm Single-Row Director & Cue Controls */}
              <EmotionToolbar
                intensity={emotionIntensity}
                onIntensityChange={setEmotionIntensity}
                onAutoTag={handleAutoTagEmotions}
                onCancelAutoTag={handleCancelAutoTag}
                isTagging={isTaggingEmotions}
                hasText={text.trim().length > 0}
                scriptText={text}
                tagCount={emotionTagCount}
                isTagView={isTagView}
                onToggleTagView={() => setIsTagView((prev) => !prev)}
                onStripTags={handleStripEmotionTags}
                onInsertTag={handleInsertEmotionTag}
                customTags={customEmotionTags}
                onSaveCustomTag={(tag, hint) => {
                  const norm = normalizeTagName(tag);
                  if (!norm) return;
                  setCustomEmotionTags((prev) =>
                    prev.some((c) => c.tag === norm)
                      ? prev
                      : [{ tag: norm, hint: hint || 'Custom saved cue' }, ...prev]
                  );
                }}
                onDeleteCustomTag={(tag) => {
                  const norm = normalizeTagName(tag);
                  setCustomEmotionTags((prev) => prev.filter((c) => c.tag !== norm));
                }}
                directorNote={directorNote}
                onDismissNote={() => setDirectorNote('')}
                onUndoDirector={preEmotionDraft !== null ? handleUndoDirector : undefined}
                activeCharacterLabel={activeCharacterLabel}
                onOptimizeScript={handleOptimizeScript}
                onCancelOptimize={handleCancelOptimize}
                isOptimizing={isOptimizingScript}
                optimizeTagMode={optimizeTagMode}
                onOptimizeTagModeChange={setOptimizeTagMode}
                optimizeUseIpa={optimizeUseIpa}
                onOptimizeUseIpaChange={setOptimizeUseIpa}
                optimizeNumberLanguage={optimizeNumberLanguage}
                onOptimizeNumberLanguageChange={setOptimizeNumberLanguage}
                pitchExpression={pitchExpression}
                onPitchExpressionChange={setPitchExpression}
                disabled={isGenerating}
              />

              {/* Compact Optimization Audit Bar (bottom sheet on mobile, collapsible on desktop) */}
              {optimizationResult && (
                <div className="shrink-0">
                  <ScriptOptimizerPanel
                    result={optimizationResult}
                    onRestoreOriginal={handleRestoreOptimizedOriginal}
                    onDismiss={() => setOptimizationResult(null)}
                  />
                </div>
              )}

              {/* Script Text Sheet (internally scrollable) */}
              <div className="flex-1 relative min-h-0 flex flex-col bg-[var(--studio-paper)] overflow-hidden">
                <div
                  ref={editorRef}
                  role="textbox"
                  aria-multiline="true"
                  aria-label="Script text editor"
                  contentEditable={!isGenerating}
                  onInput={handleInput}
                  onPaste={handlePaste}
                  onBlur={saveEditorSelection}
                  onKeyUp={saveEditorSelection}
                  onMouseUp={saveEditorSelection}
                  data-placeholder="Write or paste your script here..."
                  className={`rich-text-editor flex-1 min-h-0 w-full px-4 py-3 sm:px-6 sm:py-5 text-[15px] sm:text-base leading-[1.7] sm:leading-[1.8] text-[var(--studio-ink)] focus:outline-none overflow-y-auto custom-scrollbar ${
                    isTagView && emotionTagCount > 0 ? 'hidden' : ''
                  }`}
                  suppressContentEditableWarning={true}
                />

                {/* Quiet inline starter actions shown ONLY when empty on mobile */}
                {!text.trim() && !isGenerating && (
                  <div className="flex lg:hidden items-center gap-2 px-4 pb-3 pt-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsDocumentScannerOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-xl text-xs font-medium bg-[var(--studio-well)] border border-[var(--studio-rule)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] active:scale-[0.98] transition-all"
                    >
                      <Upload className="w-3.5 h-3.5 text-[var(--studio-accent-text)]" />
                      <span>Import file</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateEditorText(DEFAULT_TEXT, true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-xl text-xs font-medium bg-[var(--studio-well)] border border-[var(--studio-rule)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] active:scale-[0.98] transition-all"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[var(--studio-brass)]" />
                      <span>Try sample</span>
                    </button>
                  </div>
                )}

                {isTagView && emotionTagCount > 0 && (
                  <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
                    <EmotionTagViewer
                      text={text}
                      onRemoveTagAt={handleRemoveTagAt}
                      onSwitchToEdit={() => {
                        setIsTagView(false);
                        setTimeout(() => editorRef.current?.focus(), 0);
                      }}
                    />
                  </div>
                )}

                {isGenerating && currentSegmentPreview && (
                  <div className="px-3.5 py-1.5 border-t border-[var(--studio-rule-soft)] bg-[var(--studio-well)]/60 flex items-center gap-2 text-xs pointer-events-none shrink-0 min-w-0">
                    <span className="font-mono font-semibold text-[var(--studio-tally)] tabular-nums whitespace-nowrap shrink-0">
                      Take {Math.min(processedChunks + 1, Math.max(1, totalChunksCount))}/{Math.max(1, totalChunksCount)}
                    </span>
                    <span className="text-[var(--studio-ink-muted)] truncate flex-1 min-w-0">
                      {currentSegmentPreview}
                    </span>
                  </div>
                )}
              </div>

              {/* Footer stats bar — single source of truth for word/duration/char counts */}
              <div className="px-3 sm:px-4 py-1.5 border-t border-[var(--studio-rule)] bg-[var(--studio-well)]/45 flex items-center justify-between gap-2 text-[11px] font-mono text-[var(--studio-ink-muted)] tabular-nums shrink-0 min-w-0">
                <div className="flex items-center gap-x-1.5 sm:gap-x-2 min-w-0 truncate">
                  <span className="sm:hidden shrink-0">{wordCount.toLocaleString()}w</span>
                  <span className="hidden sm:inline shrink-0">{wordCount.toLocaleString()} words</span>
                  <span aria-hidden="true">·</span>
                  <span className="shrink-0">{estDurationLabel}</span>
                  {emotionTagCount > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[var(--studio-accent-text)] font-semibold shrink-0">
                        <span className="sm:hidden">{emotionTagCount}c</span>
                        <span className="hidden sm:inline">
                          {emotionTagCount} {emotionTagCount === 1 ? 'cue' : 'cues'}
                        </span>
                      </span>
                    </>
                  )}
                  {charCount > 100000 && (
                    <>
                      <span aria-hidden="true" className="hidden sm:inline">·</span>
                      <span className="hidden sm:inline text-[var(--studio-brass)] font-sans font-semibold">
                        Long script (use Save Partial or Takes)
                      </span>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={charCount > MAX_CHARS * 0.9 ? 'text-[var(--studio-tally)] font-semibold' : ''}>
                    {charCount.toLocaleString()}
                    <span className="hidden sm:inline"> / {MAX_CHARS.toLocaleString()}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsDocumentScannerOpen(true)}
                    disabled={isGenerating}
                    aria-label="Import document or image"
                    title="Import file or scan image"
                    className="lg:hidden inline-flex items-center justify-center w-7 h-7 rounded-lg border border-[var(--studio-rule)] bg-[var(--studio-btn)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-accent-text)] active:scale-95 disabled:opacity-40"
                  >
                    <Upload className="w-3.5 h-3.5" />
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
                      title="Clear script text"
                      className="lg:hidden inline-flex items-center justify-center w-7 h-7 rounded-lg border border-[var(--studio-rule)] bg-[var(--studio-btn)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-tally)] active:scale-95 disabled:opacity-40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="bg-[var(--studio-tally)]/10 border-t border-[var(--studio-tally)]/25 px-4 py-2.5 flex items-center gap-3 shrink-0"
                >
                  <AlertCircle className="w-4 h-4 text-[var(--studio-tally)] shrink-0" />
                  <p className="text-xs sm:text-sm text-[var(--studio-tally)] font-semibold flex-1">
                    {error}
                  </p>
                  <button
                    type="button"
                    onClick={() => setError('')}
                    className="px-2.5 py-1 min-h-[30px] rounded-lg bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-xs font-semibold text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)]"
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </section>
          </div>
        </main>

        {/* ALWAYS-VISIBLE DOCKED TRANSPORT & NATIVE MOBILE TAB BAR */}
        <footer
          aria-label="Audio Recorder and Player"
          className="relative z-20 w-full shrink-0 border-t border-[var(--studio-rule)] tape-deck-surface"
        >
          {isGenerating && (
            <div className="hidden md:block absolute left-0 right-0 top-0 h-0.5 bg-[var(--studio-rule)] overflow-hidden">
              <div
                className={`h-full transition-[width] duration-300 ease-out ${
                  isRateLimit ? 'bg-[var(--studio-brass)]' : 'bg-[var(--studio-tally)]'
                }`}
                style={{ width: `${Math.max(2, progress)}%` }}
              />
            </div>
          )}

          <div className="w-full max-w-[1600px] mx-auto px-3 sm:px-5 py-2 sm:py-2.5">
            <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2 md:gap-3">
              <div className="flex-1 min-w-0">
                {status === TTSStatus.SUCCESS && audioUrl ? (
                  <StudioAudioPlayer
                    audioRef={audioRef}
                    audioUrl={audioUrl}
                    playbackRate={playbackRate}
                    speedOptions={SPEED_OPTIONS}
                    onSpeedChange={setPlaybackRate}
                    onDownload={handleDownload}
                    segmentCount={segmentSummaries.length}
                    showSegmentsList={showSegmentsList}
                    onToggleSegments={() => setShowSegmentsList(!showSegmentsList)}
                    isDarkMode={isDarkMode}
                    onMediaPlay={() => {
                      stopLiveMonitorAudio();
                      setStopPreviewToken((t) => t + 1);
                      wireFinishedPlayerMediaSession();
                      if ('mediaSession' in navigator) {
                        navigator.mediaSession.playbackState = 'playing';
                      }
                    }}
                    onMediaPause={() => {
                      if ('mediaSession' in navigator) {
                        navigator.mediaSession.playbackState = 'paused';
                      }
                    }}
                    onMediaEnded={() => {
                      if ('mediaSession' in navigator) {
                        navigator.mediaSession.playbackState = 'none';
                      }
                    }}
                  />
                ) : isGenerating ? (
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 md:gap-3 min-w-0">
                    {/* Mobile + Desktop Live Progress Info */}
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {/* Desktop canvas visualizer only (never squeezes mobile text!) */}
                      <div className="hidden md:block shrink-0">
                        <TapeDeckVisualizer
                          analyser={analyserRef.current}
                          isActive={livePreview && !isPreviewPaused}
                          isRecording
                          isDarkMode={isDarkMode}
                          progress={progress}
                          compact
                        />
                      </div>

                      {/* Mobile animated equalizer bars */}
                      <div
                        aria-hidden="true"
                        className="flex md:hidden items-end gap-[3px] h-7 px-2 py-1 rounded-xl bg-[var(--studio-tally)]/12 shrink-0"
                      >
                        {[0, 120, 240, 90].map((delay, idx) => (
                          <span
                            key={idx}
                            className={`w-[3px] rounded-full bg-[var(--studio-tally)] ${
                              isPreviewPaused ? 'eq-bar-paused h-full' : 'eq-bar h-full'
                            }`}
                            style={{ animationDelay: `${delay}ms` }}
                          />
                        ))}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2 min-w-0">
                          <p className="text-xs sm:text-[13px] font-semibold text-[var(--studio-ink)] tabular-nums truncate">
                            Take {Math.min(processedChunks + 1, Math.max(1, totalChunksCount))} of {Math.max(1, totalChunksCount)}
                            {activeKeyIndex !== null && (
                              <span className="ml-2 font-mono text-[11px] font-medium text-[var(--studio-accent-text)]">
                                · Key {activeKeyIndex}
                              </span>
                            )}
                          </p>
                          <span className="font-mono text-xs font-semibold tabular-nums text-[var(--studio-tally)] shrink-0">
                            {Math.round(progress)}%
                          </span>
                        </div>

                        {/* Crisp linear progress track visible directly above controls */}
                        <div className="w-full h-1.5 rounded-full bg-[var(--studio-rule)] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-[width] duration-300 ease-out ${
                              isRateLimit ? 'bg-[var(--studio-brass)]' : 'recording-progress-fill'
                            }`}
                            style={{ width: `${Math.max(3, progress)}%` }}
                          />
                        </div>

                        <p
                          className={`text-[11px] sm:text-xs truncate flex items-center gap-1.5 ${
                            isRateLimit
                              ? 'text-[var(--studio-brass)] font-semibold'
                              : 'text-[var(--studio-ink-muted)]'
                          }`}
                        >
                          {isRateLimit ? (
                            <Clock className="w-3 h-3 shrink-0" />
                          ) : (
                            <Loader2 className="w-3 h-3 animate-spin shrink-0 text-[var(--studio-tally)]" />
                          )}
                          <span className="truncate">{progressMessage || 'Synthesizing take...'}</span>
                        </p>
                      </div>
                    </div>

                    {/* Clean single-line action row — zero overlap on 360px phones */}
                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 w-full md:w-auto">
                      {livePreview && (
                        <button
                          type="button"
                          onClick={togglePreviewPause}
                          className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[38px] md:min-h-[36px] rounded-xl bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-xs font-semibold text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)] transition-all active:scale-[0.98] whitespace-nowrap"
                        >
                          {isPreviewPaused ? (
                            <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                          ) : (
                            <Pause className="w-3.5 h-3.5 fill-current shrink-0" />
                          )}
                          <span>{isPreviewPaused ? 'Resume' : 'Pause'}</span>
                        </button>
                      )}

                      {keyCount > 1 && (
                        <button
                          type="button"
                          onClick={handleSkipKey}
                          className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[38px] md:min-h-[36px] rounded-xl bg-[var(--studio-btn)] border border-[var(--studio-btn-border)] text-xs font-semibold text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)] transition-all active:scale-[0.98] whitespace-nowrap"
                          title="Force switch to another API key"
                        >
                          <FastForward className="w-3.5 h-3.5 shrink-0" />
                          <span>Skip</span>
                          <span className="hidden sm:inline">Key</span>
                        </button>
                      )}

                      {processedChunks > 0 && (
                        <button
                          type="button"
                          onClick={handleDownloadPartial}
                          className="flex-1 md:flex-none inline-flex items-center justify-center gap-1 px-2.5 sm:px-3 py-1.5 min-h-[38px] md:min-h-[36px] rounded-xl bg-[var(--studio-ready-soft)] border border-[var(--studio-ready)]/35 text-[var(--studio-ready)] text-xs font-semibold hover:bg-[var(--studio-ready)]/18 transition-all active:scale-[0.98] whitespace-nowrap"
                          title="Download segments generated so far"
                        >
                          <Save className="w-3.5 h-3.5 shrink-0" />
                          <span className="sm:hidden">Save ({processedChunks})</span>
                          <span className="hidden sm:inline">Save Partial ({processedChunks})</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleStop}
                        className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-1.5 min-h-[38px] md:min-h-[36px] rounded-xl bg-[var(--studio-tally-bg)] hover:bg-[var(--studio-tally-hover)] text-white text-xs font-semibold shadow-xs transition-all active:scale-[0.98] whitespace-nowrap"
                      >
                        <StopCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>Stop</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 md:gap-3">
                    <div className="hidden md:flex items-center gap-3 min-w-0 flex-1">
                      <div className="shrink-0">
                        <TapeDeckVisualizer
                          analyser={null}
                          isActive={false}
                          isRecording={false}
                          isDarkMode={isDarkMode}
                          progress={0}
                          compact
                        />
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-semibold text-[var(--studio-ink)] truncate">
                          {progressMessage || (hasCustomDraft ? 'Ready to generate speech' : 'Studio ready — edit or paste a script')}
                        </p>
                        <p className="text-xs text-[var(--studio-ink-muted)] truncate">
                          Voice: <strong className="font-semibold text-[var(--studio-ink)]">{selectedVoice}</strong> · {selectedLanguage === 'hi' ? 'Hindi' : selectedLanguage === 'hinglish' ? 'Hinglish' : 'English'}
                          {activeStylePreset ? ` · ${activeStylePreset.label}` : ''}
                        </p>
                      </div>
                    </div>

                    {/* Desktop Monitor Live & Save Partial */}
                    <div className="hidden md:flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        aria-pressed={livePreview}
                        onClick={() => setLivePreview(!livePreview)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl border text-xs font-semibold shadow-xs transition-all active:scale-[0.98] whitespace-nowrap ${
                          livePreview
                            ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)] border-[var(--studio-accent)]/45'
                            : 'bg-[var(--studio-btn)] text-[var(--studio-ink-muted)] border-[var(--studio-btn-border)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-btn-hover)]'
                        }`}
                        title="Stream audio segments live while rendering"
                      >
                        <Radio className="w-3.5 h-3.5" />
                        <span>Monitor Live: {livePreview ? 'On' : 'Off'}</span>
                      </button>

                      {pcmChunksRef.current.length > 0 && (
                        <button
                          type="button"
                          onClick={handleDownloadPartial}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl bg-[var(--studio-ready-soft)] border border-[var(--studio-ready)]/35 text-[var(--studio-ready)] text-xs font-semibold hover:bg-[var(--studio-ready)]/18 transition-all whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Save Partial ({processedChunks})</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {!isGenerating && (
                <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
                  {/* Mobile compact Live Monitor icon toggle + Save Partial */}
                  {status !== TTSStatus.SUCCESS && (
                    <button
                      type="button"
                      aria-pressed={livePreview}
                      aria-label={`Live Monitor ${livePreview ? 'On' : 'Off'}`}
                      onClick={() => setLivePreview(!livePreview)}
                      title={`Monitor Live: ${livePreview ? 'On' : 'Off'}`}
                      className={`flex md:hidden items-center justify-center gap-1 px-2.5 h-[44px] rounded-xl border text-xs font-semibold shrink-0 shadow-xs transition-all active:scale-[0.98] ${
                        livePreview
                          ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)] border-[var(--studio-accent)]/45'
                          : 'bg-[var(--studio-btn)] text-[var(--studio-ink-muted)] border-[var(--studio-btn-border)]'
                      }`}
                    >
                      <Radio className="w-4 h-4" />
                      <span className="text-[11px]">{livePreview ? 'Live' : 'Off'}</span>
                    </button>
                  )}

                  {status !== TTSStatus.SUCCESS && pcmChunksRef.current.length > 0 && (
                    <button
                      type="button"
                      onClick={handleDownloadPartial}
                      aria-label={`Save partial audio (${processedChunks} chunks)`}
                      className="flex md:hidden items-center justify-center px-2.5 h-[44px] rounded-xl bg-[var(--studio-ready-soft)] border border-[var(--studio-ready)]/35 text-[var(--studio-ready)] text-xs font-semibold shrink-0"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleGenerate}
                    disabled={!text.trim()}
                    className={`flex-1 md:flex-none md:w-auto px-5 sm:px-6 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--studio-accent)] dark:focus-visible:ring-offset-[#101217] ${
                      !text.trim()
                        ? 'bg-[var(--studio-well)] border border-[var(--studio-rule)] text-[var(--studio-ink-muted)] cursor-not-allowed'
                        : 'studio-primary-cta'
                    }`}
                  >
                    {status === TTSStatus.SUCCESS ? (
                      <RefreshCcw className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4 fill-current" />
                    )}
                    <span>{status === TTSStatus.SUCCESS ? 'Record Again' : 'Generate Speech'}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Collapsible Individual Takes List */}
            {status === TTSStatus.SUCCESS && showSegmentsList && segmentSummaries.length > 1 && (
              <div className="mt-2.5 pt-2.5 border-t border-[var(--studio-rule)] space-y-2 max-h-36 overflow-y-auto custom-scrollbar">
                <p className="text-xs font-semibold text-[var(--studio-ink)]">
                  Individual Takes (safe downloads for long scripts)
                </p>
                <div className="space-y-1.5">
                  {segmentSummaries.map((seg) => (
                    <div
                      key={seg.index}
                      className="flex items-center justify-between gap-3 p-2 rounded-xl bg-[var(--studio-well)] border border-[var(--studio-rule)] text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-[var(--studio-ink)] tabular-nums">
                          Take {seg.index} · {seg.voice} ({seg.charCount} chars)
                        </p>
                        <p className="text-[var(--studio-ink-muted)] truncate">{seg.previewText}</p>
                      </div>
                      <a
                        href={seg.wavUrl}
                        download={`tiwary-segment-${seg.index}.wav`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[32px] rounded-lg bg-[var(--studio-ready-soft)] border border-[var(--studio-ready)]/35 text-[var(--studio-ready)] font-semibold hover:bg-[var(--studio-ready)]/18 shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>WAV</span>
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Native 3-Tab Bottom Navigation Bar (Mobile & Tablet < lg) */}
          <nav
            aria-label="Primary Studio Views"
            className="grid lg:hidden grid-cols-3 border-t border-[var(--studio-rule)] bg-[var(--studio-paper)]/95 backdrop-blur-md safe-pb"
          >
            {(
              [
                { id: 'script', label: 'Script', icon: FileEdit },
                { id: 'voice', label: 'Voice', icon: Mic },
                { id: 'style', label: 'Style', icon: SlidersHorizontal },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = mobileTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMobileTab(tab.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[50px] pt-1.5 pb-1 transition-colors active:scale-[0.97] ${
                    active
                      ? 'text-[var(--studio-accent-text)] font-semibold'
                      : 'text-[var(--studio-ink-muted)] font-medium hover:text-[var(--studio-ink)]'
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-[var(--studio-accent)]"
                    />
                  )}
                  <Icon className="w-5 h-5" />
                  <span className="text-[11px] leading-tight">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </footer>

        {/* Native Mobile Tools Bottom Sheet Menu */}
        {isMobileMenuOpen && (
          <div
            className="fixed inset-0 z-50 md:hidden flex items-end bg-black/50 backdrop-blur-xs"
            onClick={() => setIsMobileMenuOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Studio tools menu"
          >
            <div
              className="w-full bg-[var(--studio-paper)] rounded-t-3xl border-t border-[var(--studio-rule)] shadow-2xl overflow-hidden safe-pb"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-center pt-2.5 pb-1" aria-hidden="true">
                <span className="w-10 h-1 rounded-full bg-[var(--studio-btn-border)]" />
              </div>
              <div className="px-4 py-2.5 flex items-center justify-between border-b border-[var(--studio-rule)]">
                <h2 className="text-sm font-semibold text-[var(--studio-ink)]">Studio Tools</h2>
                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(false)}
                  aria-label="Close studio tools menu"
                  className="w-9 h-9 rounded-xl bg-[var(--studio-well)] border border-[var(--studio-rule)] flex items-center justify-center text-[var(--studio-ink-muted)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-2 divide-y divide-[var(--studio-rule-soft)] max-h-[65dvh] overflow-y-auto custom-scrollbar">
                {[
                  {
                    icon: Upload,
                    label: 'Import File / Scan',
                    desc: 'PDF, DOCX, TXT, MD, or photo OCR',
                    onClick: () => {
                      setMobileTab('script');
                      setIsDocumentScannerOpen(true);
                    },
                  },
                  {
                    icon: Sparkles,
                    label: 'Load Sample Script',
                    desc: 'Try a ready-made starter script',
                    onClick: () => {
                      setMobileTab('script');
                      updateEditorText(DEFAULT_TEXT, true);
                    },
                  },
                  ...(text.trim().length > 0
                    ? [
                        {
                          icon: Trash2,
                          label: 'Clear Script',
                          desc: 'Erase current draft (with Undo)',
                          onClick: () => {
                            setUndoDraft(text);
                            updateEditorText('', false);
                            setMobileTab('script');
                          },
                        },
                      ]
                    : []),
                  {
                    icon: Cpu,
                    label: 'AI Models',
                    desc: `${getModelShortLabel(ttsModel)} · ${getModelShortLabel(intelligenceModel)}`,
                    onClick: () => setIsModelsOpen(true),
                  },
                  {
                    icon: History,
                    label: 'Script History',
                    desc: `${scriptHistory.length} saved ${scriptHistory.length === 1 ? 'script' : 'scripts'}`,
                    onClick: () => setIsHistoryOpen(true),
                  },
                  {
                    icon: Settings,
                    label: 'Settings & RPM',
                    desc: `${rpmLimit} RPM per key`,
                    onClick: () => setIsSettingsOpen(true),
                  },
                  {
                    icon: HelpCircle,
                    label: 'Guide & Tips',
                    desc: 'How voices, cues & keys work',
                    onClick: () => setIsHelpOpen(true),
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        item.onClick();
                      }}
                      className="w-full flex items-center gap-3 px-3 py-3 min-h-[56px] text-left rounded-xl hover:bg-[var(--studio-well)] active:bg-[var(--studio-well)] transition-colors"
                    >
                      <div className="w-9 h-9 rounded-xl bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-[var(--studio-ink)]">{item.label}</p>
                        <p className="text-xs text-[var(--studio-ink-muted)] truncate">{item.desc}</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[var(--studio-ink-muted)] shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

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
          getKeyForRequest={() => getKeyProviderForUtility(intelligenceModel)}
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
          getKeyForRequest={() => getKeyProviderForUtility(intelligenceModel)}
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
  );
}
