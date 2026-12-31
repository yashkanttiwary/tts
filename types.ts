export interface VoiceOption {
  name: string;
  gender: 'Male' | 'Female' | 'Neutral';
  style: string;
  description: string;
  sampleUrl?: string;
}

export type PresetCategory =
  | 'Essentials'
  | 'Ads & Creators'
  | 'Cinema & Drama'
  | 'Books & Docs'
  | 'Robots & Calm'
  | 'Poetry & Music'
  | 'User Prompts';

export interface PresetOption {
  id?: string;
  label: string;
  category: PresetCategory;
  subtitle?: string;
  tooltip: string;
  prompt: string;
  isUser?: boolean;
}

export type GoogleModelCategory = 'tts' | 'intelligence';

export interface GoogleModelOption {
  id: string;
  name: string;
  shortLabel: string;
  category: GoogleModelCategory;
  badge: string;
  description: string;
  apiMode: 'interactions' | 'standard';
  requiresPaid?: boolean;
}

export interface DiscoveredGoogleModel {
  id: string;
  displayName: string;
  description: string;
  category: GoogleModelCategory;
}

export interface ScriptHistoryItem {
  id: string;
  title: string;
  text: string;
  voice: string;
  language: string;
  instruction: string;
  createdAt: number;
}

export interface SegmentSummary {
  index: number;
  voice: string;
  charCount: number;
  previewText: string;
  wavUrl: string;
  modelUsed?: string;
}

export type PitchExpressionLevel = 'natural' | 'expressive' | 'dramatic';

export interface PronunciationHint {
  original: string;
  rendered: string;
  intendedReading: string;
  reason?: string;
  confidence?: string;
}

export interface GenerationConfig {
  text: string;
  instruction: string;
  voice: string;
  language: string;
  previousContext?: string;
  model?: string;
  allowFallback?: boolean;
  pitchExpression?: PitchExpressionLevel;
  pronunciationHints?: PronunciationHint[];
}

export enum TTSStatus {
  IDLE = 'IDLE',
  GENERATING = 'GENERATING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR',
}
