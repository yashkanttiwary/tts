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
  KeyErrorInfo,
  KeyPoolController,
  isDailyQuotaError,
  isInvalidKeyError,
  parseRetryAfterMs,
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
import AudioVisualizer from './components/AudioVisualizer';
import StudioAudioPlayer from './components/StudioAudioPlayer';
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

  // Rate Limiting & Cooldown Tracking Refs
  const requestHistoryRef = useRef<Record<string, number[]>>({});
  const modelCooldownRef = useRef<
    Record<string, { until: number; reason: 'rate_limit' | 'daily_quota' | 'transient' }>
  >({});
  const invalidKeysRef = useRef<Record<string, number>>({});
  const lastPickedKeyIndexRef = useRef<number>(-1);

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
  const [isDirectionExpanded, setIsDirectionExpanded] = useState<boolean>(false);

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

  // Emotion Direction & Pitch State
  const [emotionIntensity, setEmotionIntensity] = useState<EmotionIntensity>('balanced');
  const [pitchExpression, setPitchExpression] = useState<PitchExpressionLevel>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PITCH_EXPRESSION) as PitchExpressionLevel | null;
      if (saved && ['natural', 'expressive', 'dramatic'].includes(saved)) return saved;
    } catch {
      // ignore
    }
    return 'expressive';
  });
  const [isTaggingEmotions, setIsTaggingEmotions] = useState(false);
  const [isTagView, setIsTagView] = useState(false);
  const [directorNote, setDirectorNote] = useState('');
  const [preEmotionDraft, setPreEmotionDraft] = useState<string | null>(null);

  // Script Optimization Director State
  const [isOptimizingScript, setIsOptimizingScript] = useState(false);
  const [optimizeTagMode, setOptimizeTagMode] = useState<ScriptOptimizeTagMode>('six-tag');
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
        poolController
      );

      setPreEmotionDraft(currentText);
      setUndoDraft(null);
      updateEditorText(result.directedScript, false);
      setIsTagView(result.tagCount > 0);
      setDirectorNote(
        `${result.characterRead} (${result.tagCount} ${result.tagCount === 1 ? 'cue' : 'cues'})`
      );
    } catch (err: any) {
      setError(err?.message || 'Failed to add emotion tags.');
    } finally {
      setIsTaggingEmotions(false);
    }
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

    setIsOptimizingScript(true);
    setError('');
    setDirectorNote('');

    try {
      const poolController = createKeyPoolController(intelligenceModel);
      const result = await optimizeScriptText(
        {
          text: currentText,
          tagMode: optimizeTagMode,
          useIpa: optimizeUseIpa,
          numberLanguage: optimizeNumberLanguage,
          characterLabel: activeCharacterLabel,
          characterStyle: instruction.trim(),
          model: intelligenceModel,
        },
        poolController
      );

      setOptimizationResult(result);
      setPreEmotionDraft(null);
      setUndoDraft(null);
      updateEditorText(result.voTtsFinal, false);
      setIsTagView(countEmotionTags(result.voTtsFinal) > 0);
    } catch (err: any) {
      setError(err?.message || 'Failed to optimize script.');
    } finally {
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

  const resetKeyHealth = useCallback(() => {
    requestHistoryRef.current = {};
    modelCooldownRef.current = {};
    invalidKeysRef.current = {};
    lastPickedKeyIndexRef.current = -1;
  }, []);

  const handleSaveApiKeys = (keys: string[], rememberInBrowser: boolean) => {
    setApiKeys(keys);
    apiKeysRef.current = keys;
    resetKeyHealth();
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
    resetKeyHealth();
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
  const getCooldownKey = (key: string, modelId?: string) => `${modelId || '*'}::${key}`;

  const getKeyStatus = useCallback(
    (key: string, index: number, now: number, modelId?: string) => {
      if (!requestHistoryRef.current[key]) {
        requestHistoryRef.current[key] = [];
      }
      requestHistoryRef.current[key] = requestHistoryRef.current[key].filter(
        (timestamp) => now - timestamp < RATE_WINDOW_MS
      );
      const history = requestHistoryRef.current[key];
      const count = history.length;

      let rpmWait = 0;
      if (count >= rpmLimit) {
        const oldestRequestTime = history[0];
        const timeSinceOldest = now - oldestRequestTime;
        rpmWait = Math.max(0, RATE_WINDOW_MS - timeSinceOldest + 1000);
      }

      // Invalid/auth-rejected keys are blocked globally
      const invalidUntil = invalidKeysRef.current[key] || 0;
      if (invalidUntil > now) {
        return {
          key,
          index,
          waitTime: invalidUntil - now,
          count,
          reason: 'invalid' as const,
        };
      }

      // Check both global skip ('*') and model-specific cooldown
      let cooldownWait = 0;
      let cooldownReason: 'rate_limit' | 'daily_quota' | 'transient' | null = null;
      const entries = [
        { k: getCooldownKey(key, '*'), entry: modelCooldownRef.current[getCooldownKey(key, '*')] },
        ...(modelId
          ? [{ k: getCooldownKey(key, modelId), entry: modelCooldownRef.current[getCooldownKey(key, modelId)] }]
          : []),
      ];
      for (const { k, entry } of entries) {
        if (!entry) continue;
        if (entry.until <= now) {
          delete modelCooldownRef.current[k];
          continue;
        }
        const remaining = entry.until - now;
        if (remaining > cooldownWait) {
          cooldownWait = remaining;
          cooldownReason = entry.reason;
        }
      }

      const waitTime = Math.max(rpmWait, cooldownWait);
      const reason =
        cooldownWait >= rpmWait && cooldownReason
          ? cooldownReason
          : rpmWait > 0
          ? ('rpm' as const)
          : ('ready' as const);

      return { key, index, waitTime, count, reason };
    },
    [rpmLimit]
  );

  const getBestKey = useCallback(
    (modelId?: string) => {
      const keys = apiKeysRef.current;
      if (keys.length === 0) return null;

      const now = Date.now();
      const total = keys.length;
      const lastIdx = lastPickedKeyIndexRef.current;
      const statuses = keys.map((k, idx) => getKeyStatus(k, idx, now, modelId));

      const rank = (reason: string) => {
        if (reason === 'ready') return 0;
        if (reason === 'transient' || reason === 'rate_limit' || reason === 'rpm') return 1;
        if (reason === 'daily_quota') return 2;
        return 3; // invalid
      };

      const roundRobinDistance = (idx: number) => (idx - lastIdx - 1 + total) % total;

      statuses.sort((a, b) => {
        const readyA = a.waitTime === 0 ? 0 : 1;
        const readyB = b.waitTime === 0 ? 0 : 1;
        if (readyA !== readyB) return readyA - readyB;

        const rA = rank(a.reason);
        const rB = rank(b.reason);
        if (rA !== rB) return rA - rB;

        if (a.waitTime !== b.waitTime) return a.waitTime - b.waitTime;
        if (a.count !== b.count) return a.count - b.count;
        return roundRobinDistance(a.index) - roundRobinDistance(b.index);
      });

      return statuses[0];
    },
    [getKeyStatus]
  );

  const recordKeyUsage = useCallback((key: string) => {
    if (!requestHistoryRef.current[key]) requestHistoryRef.current[key] = [];
    requestHistoryRef.current[key].push(Date.now());
  }, []);

  const reportKeyError = useCallback((key: string, info: KeyErrorInfo, modelId?: string) => {
    if (!key) return;
    const now = Date.now();
    if (info.isInvalidKey || info.status === 401 || info.status === 403) {
      invalidKeysRef.current[key] = now + 60 * 60 * 1000;
      return;
    }
    if (info.isDailyQuota) {
      modelCooldownRef.current[getCooldownKey(key, modelId)] = {
        until: now + 30 * 60 * 1000,
        reason: 'daily_quota',
      };
      return;
    }
    if (info.status === 503) {
      modelCooldownRef.current[getCooldownKey(key, modelId)] = {
        until: now + 10 * 1000,
        reason: 'transient',
      };
      return;
    }
    // Standard 429 RPM rate limit
    const waitMs = Math.min(120 * 1000, Math.max(info.retryAfterMs ?? 20 * 1000, 5000));
    modelCooldownRef.current[getCooldownKey(key, modelId)] = {
      until: now + waitMs,
      reason: 'rate_limit',
    };
  }, []);

  const reportKeySuccess = useCallback((key: string, modelId?: string) => {
    if (!key) return;
    delete invalidKeysRef.current[key];
    delete modelCooldownRef.current[getCooldownKey(key, modelId)];
    delete modelCooldownRef.current[getCooldownKey(key, '*')];
  }, []);

  const createKeyPoolController = useCallback(
    (defaultModelId?: string): KeyPoolController => ({
      getPoolSize: () => apiKeysRef.current.length,
      getKeyLabel: (key: string) => {
        const idx = apiKeysRef.current.indexOf(key);
        return idx !== -1 ? `Key ${idx + 1}/${apiKeysRef.current.length}` : 'Key';
      },
      getKey: (peek: boolean = false, modelId?: string) => {
        if (apiKeysRef.current.length === 0) return '';
        const best = getBestKey(modelId || defaultModelId);
        if (!best) throw new Error('No API keys available.');

        if (!peek) {
          lastPickedKeyIndexRef.current = best.index;
          if (activeKeyRef.current !== best.key) {
            activeKeyRef.current = best.key;
            setActiveKeyIndex(best.index + 1);
          }
          recordKeyUsage(best.key);
        }
        return best.key;
      },
      reportError: (key: string, info: KeyErrorInfo, modelId?: string) => {
        reportKeyError(key, info, modelId || defaultModelId);
      },
      reportSuccess: (key: string, modelId?: string) => {
        reportKeySuccess(key, modelId || defaultModelId);
      },
    }),
    [getBestKey, recordKeyUsage, reportKeyError, reportKeySuccess]
  );

  const getKeyForUtilityRequest = useCallback((): string | null => {
    const best = getBestKey();
    if (!best) return null;
    lastPickedKeyIndexRef.current = best.index;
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
    // Put key on a real 60s global cooldown so rotation immediately advances past it
    modelCooldownRef.current[getCooldownKey(currentKey, '*')] = {
      until: now + 60 * 1000,
      reason: 'rate_limit',
    };

    const currentIdx = apiKeysRef.current.indexOf(currentKey) + 1;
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
      const poolSize = apiKeysRef.current.length;
      const maxTries = Math.max(1, poolSize);
      let segments: SpeakerSegment[] | null = null;
      let lastErr: any;

      for (let attempt = 0; attempt < maxTries; attempt++) {
        const keyData = poolSize > 0 ? getBestKey(intelligenceModel) : null;
        const keyToUse = keyData ? keyData.key : '';
        if (keyToUse && keyData) {
          lastPickedKeyIndexRef.current = keyData.index;
          recordKeyUsage(keyToUse);
        }
        try {
          segments = await detectSpeakers(currentText, keyToUse, undefined, intelligenceModel);
          if (keyToUse) reportKeySuccess(keyToUse, intelligenceModel);
          break;
        } catch (err: any) {
          lastErr = err;
          const msg = String(err?.message || '');
          const statusCode = err?.status;
          if (
            keyToUse &&
            (statusCode === 429 ||
              statusCode === 503 ||
              statusCode === 401 ||
              statusCode === 403 ||
              msg.includes('429') ||
              msg.includes('RESOURCE_EXHAUSTED'))
          ) {
            reportKeyError(
              keyToUse,
              {
                status: statusCode,
                message: msg,
                retryAfterMs: parseRetryAfterMs(msg),
                isDailyQuota: isDailyQuotaError(msg),
                isInvalidKey: isInvalidKeyError(statusCode, msg),
              },
              intelligenceModel
            );
            continue;
          }
          throw err;
        }
      }
      if (!segments) {
        throw lastErr || new Error('Failed to detect speakers.');
      }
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

  return (
    <div className={isDarkMode ? 'dark' : ''}>
      <audio ref={silentAudioRef} id="background-audio" loop playsInline src={silentWavUrl || undefined} />

      <div className="min-h-screen studio-bench text-slate-900 dark:text-slate-100 transition-colors duration-200">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-4 sm:py-5 flex flex-col gap-4 sm:gap-5">
          {/* Top Console Strip */}
          <header className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-slate-200 dark:border-slate-800/90">
            <div className="flex items-center gap-3 min-w-0">
              <span
                aria-hidden="true"
                className={`w-2.5 h-2.5 rounded-full shrink-0 transition-all ${
                  isGenerating
                    ? 'bg-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.9)] animate-pulse'
                    : status === TTSStatus.SUCCESS
                    ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]'
                    : 'bg-blue-600 dark:bg-cyan-400'
                }`}
              />
              <div className="min-w-0 flex items-center gap-2.5">
                <h1 className="text-base sm:text-xl font-bold tracking-tight text-slate-950 dark:text-white truncate">
                  Tiwary Voice Studio
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setIsModelsOpen(true)}
                aria-label="Choose Google AI models"
                title={`Speech: ${ttsModel} · OCR: ${intelligenceModel}`}
                className="p-2 sm:px-3 min-w-[40px] min-h-[40px] flex items-center justify-center gap-1.5 rounded-xl bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-blue-600 dark:hover:border-cyan-400/70 text-xs font-bold transition-colors whitespace-nowrap"
              >
                <Cpu className="w-4 h-4 text-blue-700 dark:text-cyan-400" />
                <span className="hidden sm:inline font-mono">{getModelShortLabel(ttsModel)}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsHistoryOpen(true)}
                aria-label="Open recent scripts"
                title="Recent Scripts"
                className="p-2 sm:px-3 min-w-[40px] min-h-[40px] flex items-center justify-center gap-1.5 rounded-xl bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-600 text-xs font-bold transition-colors whitespace-nowrap"
              >
                <History className="w-4 h-4" />
                <span className="hidden md:inline">History</span>
              </button>

              <button
                type="button"
                onClick={() => setIsSettingsOpen(true)}
                aria-label="Settings and RPM limits"
                title="Settings & Limits"
                className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-600 transition-colors"
              >
                <Settings className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsApiModalOpen(true)}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-2 min-h-[40px] rounded-xl border text-xs font-bold transition-colors whitespace-nowrap ${
                  hasAnyApiAccess
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300'
                    : 'bg-blue-700 hover:bg-blue-600 dark:bg-cyan-500 dark:hover:bg-cyan-400 border-blue-700 dark:border-cyan-500 text-white dark:text-slate-950'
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
                title={isDarkMode ? 'Daylight studio' : 'Obsidian booth'}
                className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-600 transition-colors"
              >
                {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => setIsHelpOpen(true)}
                aria-label="How this app works"
                title="Studio guide"
                className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-600 transition-colors"
              >
                <HelpCircle className="w-4 h-4" />
              </button>
            </div>
          </header>

          <main className="flex flex-col lg:grid lg:grid-cols-12 gap-5 lg:items-start">
            {/* Left Studio Margin Rail: Cast, Language & Multi-Speaker */}
            <aside className="lg:col-span-4 order-2 lg:order-1">
              <div className="bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] rounded-2xl p-4 sm:p-5 space-y-5 shadow-sm">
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

                <div className="h-px bg-slate-200 dark:bg-slate-800" />

                <LanguageSelector
                  selectedLanguage={selectedLanguage}
                  onSelect={setSelectedLanguage}
                  disabled={isGenerating}
                />

                <div className="h-px bg-slate-200 dark:bg-slate-800" />

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 font-mono flex items-center gap-2">
                      <Users className="w-3.5 h-3.5 text-blue-700 dark:text-cyan-400" />
                      <span>Multi-Speaker Casting</span>
                    </h3>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isMultiSpeaker}
                      aria-label="Toggle Multi-Speaker Casting"
                      onClick={() => setIsMultiSpeaker(!isMultiSpeaker)}
                      disabled={isGenerating}
                      className="min-w-[44px] min-h-[40px] inline-flex items-center justify-end focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-cyan-400 rounded-lg"
                    >
                      <span
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                          isMultiSpeaker ? 'bg-blue-700 dark:bg-cyan-500' : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            isMultiSpeaker ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </span>
                    </button>
                  </div>

                  {isMultiSpeaker && (
                    <div className="bg-slate-50 dark:bg-[#070A11] rounded-xl p-3.5 border border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleDetectSpeakers()}
                          disabled={isGenerating || isDetecting}
                          className="flex-1 min-h-[40px] flex items-center justify-center gap-2 bg-blue-700 hover:bg-blue-600 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 text-xs font-bold py-2 px-3 rounded-lg transition-colors disabled:opacity-50"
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
                          className="px-3 py-2 min-h-[40px] bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 text-xs font-bold text-slate-700 dark:text-slate-200 rounded-lg transition-colors whitespace-nowrap"
                          title="Load a sample multi-speaker dialogue script"
                        >
                          Load Dialogue
                        </button>
                      </div>

                      {speakersStaleNotice && (
                        <p className="text-xs text-amber-800 dark:text-amber-300">
                          Script changed — click Detect Speakers before generating to use updated lines.
                        </p>
                      )}

                      {detectedSpeakers.length > 0 && (
                        <div className="space-y-2.5 pt-1">
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            Assigned Voices ({detectedSpeakers.length} lines)
                          </p>
                          {(Array.from(new Set(detectedSpeakers.map((s) => s.speaker))) as string[]).map(
                            (speaker) => (
                              <div key={speaker} className="flex items-center justify-between gap-3">
                                <span
                                  className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate w-1/2"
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
                                  className="w-1/2 min-h-[40px] bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 rounded-lg text-xs px-2.5 py-2 focus:ring-2 focus:ring-blue-600/30 dark:focus:ring-cyan-400/30 focus:border-blue-600 dark:focus:border-cyan-400 outline-none text-slate-800 dark:text-slate-200"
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

                {/* Single clean hardware/rate readout */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400">
                  <span>Pool · {rpmLimit} RPM/key</span>
                  <span className="truncate">OCR · {intelligenceModel}</span>
                </div>
              </div>
            </aside>

            {/* Primary Workspace: Direction + Open Script Sheet + Docked Transport Deck */}
            <section className="lg:col-span-8 flex flex-col order-1 lg:order-2">
              <div className="bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] rounded-2xl flex flex-col flex-1 overflow-hidden shadow-sm">
                {/* Direction & Script Actions Header */}
                <div className="p-3.5 sm:px-5 sm:py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#090D16] space-y-3 shrink-0">
                  <div className="flex flex-wrap items-start gap-2">
                    <div className="flex-1 min-w-[200px] relative">
                      <textarea
                        rows={isDirectionExpanded ? 6 : 1}
                        value={instruction}
                        onChange={(e) => setInstruction(e.target.value)}
                        placeholder="Style Direction (e.g. 'Calm documentary host, deliberate pauses...')"
                        aria-label="Style direction instruction"
                        disabled={isGenerating}
                        className={`w-full min-h-[40px] bg-white dark:bg-[#070A11] border border-slate-200 dark:border-slate-800 rounded-lg py-2 pl-3.5 text-sm text-slate-900 dark:text-slate-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-600/40 dark:focus:ring-cyan-400/40 focus:border-blue-600 dark:focus:border-cyan-400 placeholder:text-slate-500 dark:placeholder:text-slate-400 custom-scrollbar resize-none ${
                          instruction.length > 60 || instruction.includes('\n') ? 'pr-24' : 'pr-3.5'
                        }`}
                      />
                      {(instruction.length > 60 || instruction.includes('\n')) && (
                        <button
                          type="button"
                          onClick={() => setIsDirectionExpanded((prev) => !prev)}
                          aria-expanded={isDirectionExpanded}
                          aria-label={isDirectionExpanded ? 'Collapse style prompt' : 'Expand full style prompt'}
                          className="absolute right-1.5 top-1.5 inline-flex items-center gap-1 px-2 py-1 min-h-[28px] rounded-md text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
                        >
                          {isDirectionExpanded ? (
                            <>
                              <span>Hide</span>
                              <ChevronUp className="w-3 h-3" />
                            </>
                          ) : (
                            <>
                              <span>Prompt</span>
                              <ChevronDown className="w-3 h-3" />
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                      <button
                        type="button"
                        onClick={() => setIsDocumentScannerOpen(true)}
                        disabled={isGenerating}
                        className="flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-xs font-bold border bg-white dark:bg-[#070A11] border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-blue-600 dark:hover:border-cyan-400/70 transition-colors disabled:opacity-50 whitespace-nowrap"
                        title="Import text from PDF, DOCX, TXT, MD, or Image"
                      >
                        <FileText className="w-3.5 h-3.5 text-blue-700 dark:text-cyan-400" />
                        <span>Import</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => updateEditorText(DEFAULT_TEXT, true)}
                        disabled={isGenerating}
                        className="flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-xs font-medium border bg-white dark:bg-[#070A11] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-600 transition-colors disabled:opacity-50 whitespace-nowrap"
                        title="Load starter sample script"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Starter Script</span>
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
                          className="flex items-center gap-1 px-3 py-2 min-h-[40px] rounded-lg text-xs font-medium border bg-white dark:bg-[#070A11] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-red-700 hover:border-red-300 dark:hover:text-red-400 transition-colors disabled:opacity-50 whitespace-nowrap"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Clear</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Categorized Quick Voice Styles */}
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

                {/* Undo banner after replacing draft or clearing */}
                {undoDraft !== null && (
                  <div className="bg-blue-50 dark:bg-cyan-950/30 border-b border-blue-200 dark:border-cyan-900/40 px-5 py-2 flex items-center justify-between gap-3 text-xs">
                    <span className="text-slate-900 dark:text-cyan-100 font-medium">
                      Previous draft replaced. Want it back?
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={handleUndoImport}
                        className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[40px] rounded-md bg-blue-700 dark:bg-cyan-500 text-white dark:text-slate-950 font-bold"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Undo</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setUndoDraft(null)}
                        className="text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white px-2.5 py-1.5 min-h-[40px] font-medium"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                )}

                {/* Character-Aware Emotion Direction Toolbar */}
                <EmotionToolbar
                  intensity={emotionIntensity}
                  onIntensityChange={setEmotionIntensity}
                  onAutoTag={handleAutoTagEmotions}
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

                {/* Script Optimization Audit Panel (VO_ORIGINAL + 6-Tag + Pronunciation/IPA + Fidelity) */}
                {optimizationResult && (
                  <ScriptOptimizerPanel
                    result={optimizationResult}
                    onRestoreOriginal={handleRestoreOptimizedOriginal}
                    onDismiss={() => setOptimizationResult(null)}
                  />
                )}

                {/* Open Script Reading Sheet */}
                <div className="flex-1 relative min-h-[260px] lg:min-h-[360px]">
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
                    className={`rich-text-editor w-full h-full min-h-[260px] max-h-[460px] lg:max-h-[500px] p-5 sm:p-7 text-base leading-[1.7] text-slate-900 dark:text-slate-100 focus:outline-none custom-scrollbar ${
                      isTagView && emotionTagCount > 0 ? 'hidden' : ''
                    }`}
                    suppressContentEditableWarning={true}
                  />

                  {isTagView && emotionTagCount > 0 && (
                    <EmotionTagViewer
                      text={text}
                      onRemoveTagAt={handleRemoveTagAt}
                      onSwitchToEdit={() => {
                        setIsTagView(false);
                        setTimeout(() => editorRef.current?.focus(), 0);
                      }}
                    />
                  )}

                  {isGenerating && (
                    <div className="absolute inset-0 bg-slate-100/80 dark:bg-[#06080E]/80 backdrop-blur-[1px] z-20 flex items-center justify-center p-6 pointer-events-none">
                      {currentSegmentPreview && (
                        <div className="max-w-md bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xl text-left space-y-1.5">
                          <p className="text-[11px] font-bold uppercase tracking-wider font-mono text-blue-700 dark:text-cyan-400">
                            Recording Take {Math.min(processedChunks + 1, Math.max(1, totalChunksCount))}
                          </p>
                          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                            {currentSegmentPreview}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Live Script Telemetry Bar */}
                <div className="px-5 sm:px-7 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D16] flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>{wordCount.toLocaleString()} words</span>
                    <span aria-hidden="true">·</span>
                    <span>Est. audio {estDurationLabel}</span>
                    {emotionTagCount > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-blue-700 dark:text-cyan-400 font-semibold">
                          {emotionTagCount} {emotionTagCount === 1 ? 'tag' : 'tags'}
                        </span>
                      </>
                    )}
                    {charCount > 100000 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-800 dark:text-amber-300 font-sans font-medium">
                          Long script (use Save So Far or Takes for export)
                        </span>
                      </>
                    )}
                  </div>
                  <span className={charCount > MAX_CHARS * 0.9 ? 'text-blue-700 dark:text-cyan-400 font-bold' : ''}>
                    {charCount.toLocaleString()} / {MAX_CHARS.toLocaleString()} chars
                  </span>
                </div>

                {/* Generation Progress Bar */}
                {isGenerating && (
                  <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070A11] px-5 py-3 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                      <div className="flex items-center gap-2">
                        <span className="inline-block w-2 h-2 rounded-full bg-blue-600 dark:bg-cyan-400 animate-pulse" />
                        <span>Recording</span>
                        {activeKeyIndex !== null && (
                          <span className="font-mono text-blue-700 dark:text-cyan-400">
                            · Key {activeKeyIndex}
                          </span>
                        )}
                      </div>
                      <span className="font-mono">{Math.round(progress)}%</span>
                    </div>
                    <div className="relative h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="absolute top-0 left-0 h-full bg-gradient-to-r from-blue-600 via-cyan-400 to-emerald-400 transition-all duration-300 ease-out"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <span className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                        Take {Math.min(processedChunks + 1, Math.max(1, totalChunksCount))} /{' '}
                        {Math.max(1, totalChunksCount)}
                      </span>

                      <div className="flex items-center gap-2.5">
                        {isRateLimit ? (
                          <span className="text-xs text-amber-700 dark:text-amber-300 font-semibold flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{progressMessage}</span>
                          </span>
                        ) : (
                          <span className="text-xs text-blue-700 dark:text-cyan-300 flex items-center gap-1.5">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>{progressMessage || 'Rendering...'}</span>
                          </span>
                        )}

                        {keyCount > 1 && (
                          <button
                            type="button"
                            onClick={handleSkipKey}
                            className="px-2.5 py-1.5 min-h-[34px] bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-700 rounded-md text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-600 dark:hover:border-cyan-400 hover:text-blue-700 dark:hover:text-cyan-300 transition-colors flex items-center gap-1"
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
                  <div className="bg-red-50 dark:bg-red-950/40 border-t border-red-200 dark:border-red-900/50 px-5 py-3 flex items-center gap-3">
                    <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0" />
                    <p className="text-xs sm:text-sm text-red-700 dark:text-red-300 font-medium flex-1">
                      {error}
                    </p>
                    <button
                      type="button"
                      onClick={() => setError('')}
                      className="text-xs font-bold text-red-800 dark:text-red-300 hover:underline px-3 py-2 min-h-[40px]"
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                {/* Docked Studio Transport & VU Deck */}
                <div className="p-4 sm:px-5 sm:py-4 bg-slate-50/90 dark:bg-[#090D16] border-t border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-stretch md:items-center gap-3.5 shrink-0">
                  <div
                    className={`flex-1 bg-white dark:bg-[#070A11] rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden ${
                      status === TTSStatus.SUCCESS ? 'p-0' : 'px-3 py-2 flex items-center min-h-[56px]'
                    }`}
                  >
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
                      <div className="w-full flex items-center justify-between gap-3">
                        <div className="flex-1 min-w-[60px]">
                          <AudioVisualizer
                            analyser={analyserRef.current}
                            isGenerating={livePreview && !isPreviewPaused}
                            isDarkMode={isDarkMode}
                          />
                        </div>

                        <div className="flex items-center gap-2 shrink-0 flex-wrap">
                          {livePreview && (
                            <button
                              type="button"
                              onClick={togglePreviewPause}
                              className={`flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border text-xs font-semibold transition-colors ${
                                isPreviewPaused
                                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 text-amber-800 dark:text-amber-300'
                                  : 'bg-blue-50 dark:bg-cyan-950/40 border-blue-300 dark:border-cyan-800 text-blue-700 dark:text-cyan-300'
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
                              className="flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-100 transition-colors"
                              title="Download segments generated so far"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>Save So Far</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={handleStop}
                            className="flex items-center gap-1.5 min-h-[40px] text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 px-3 py-2 rounded-lg border border-red-200 dark:border-red-900/50 transition-colors"
                          >
                            <StopCircle className="w-4 h-4" />
                            <span>Stop</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="w-full flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3 flex-1 min-w-[160px]">
                          <div className="w-24 sm:w-28 shrink-0">
                            <AudioVisualizer
                              analyser={null}
                              isGenerating={false}
                              isDarkMode={isDarkMode}
                            />
                          </div>
                          <span className="text-xs text-slate-600 dark:text-slate-400 truncate">
                            {progressMessage
                              ? progressMessage
                              : hasCustomDraft
                              ? 'Ready to record speech'
                              : 'Ready — edit the starter script or paste yours'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            aria-pressed={livePreview}
                            onClick={() => setLivePreview(!livePreview)}
                            className={`flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-xs font-bold border transition-colors whitespace-nowrap ${
                              livePreview
                                ? 'bg-blue-50 dark:bg-cyan-950/40 border-blue-300 dark:border-cyan-800/70 text-blue-700 dark:text-cyan-300'
                                : 'bg-slate-50 dark:bg-[#0D121C] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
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
                              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold"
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
                    <button
                      type="button"
                      onClick={handleGenerate}
                      disabled={!text.trim()}
                      className={`w-full md:w-auto px-6 py-3 min-h-[48px] rounded-xl font-bold shadow-sm flex items-center justify-center gap-2 transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-cyan-400 ${
                        !text.trim()
                          ? 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 cursor-not-allowed'
                          : 'bg-blue-700 hover:bg-blue-600 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 active:scale-[0.99]'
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
                  <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#070A11] p-4 space-y-2 max-h-56 overflow-y-auto custom-scrollbar">
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Individual Takes (safe downloads for long scripts)
                    </p>
                    {segmentSummaries.map((seg) => (
                      <div
                        key={seg.index}
                        className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                            Take {seg.index} · {seg.voice} ({seg.charCount} chars)
                          </p>
                          <p className="text-slate-600 dark:text-slate-400 truncate">{seg.previewText}</p>
                        </div>
                        <a
                          href={seg.wavUrl}
                          download={`tiwary-segment-${seg.index}.wav`}
                          className="inline-flex items-center gap-1 px-3 py-2 min-h-[36px] rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-semibold hover:bg-emerald-100 shrink-0"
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
