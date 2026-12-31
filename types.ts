export interface VoiceOption {
  name: string;
  gender: 'Male' | 'Female' | 'Neutral';
  style: string;
  description: string;
}

export interface PresetOption {
  label: string;
  prompt: string;
}

export interface GoogleModelOption {
  id: string;
  name: string;
  shortLabel: string;
  category: 'tts' | 'intelligence';
  badge: string;
  description: string;
  apiMode: 'interactions' | 'generateContent';
  requiresPaid?: boolean;
}

export interface DiscoveredGoogleModel {
  id: string;
  displayName: string;
  description: string;
  category: 'tts' | 'intelligence';
}

export interface GenerationConfig {
  text: string;
  instruction: string;
  voice: string;
  language: string;
  previousContext?: string;
  model?: string;
  allowFallback?: boolean;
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

export enum TTSStatus {
  IDLE = 'IDLE',
  GENERATING = 'GENERATING',
  PAUSED = 'PAUSED',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}
