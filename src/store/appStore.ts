/**
 * App store types and context
 */

import { createContext, useContext } from 'react';

export interface VideoData {
  videoId: string;
  title: string;
  channel: string;
  thumbnailUrl: string;
  description: string;
  transcript: string;
  hasTranscript: boolean;
  summary: string;
  keyPoints: string[];
  topics: string[];
  sentiment: string;
  analyzedAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  isStreaming?: boolean;
}

export interface AppState {
  apiKey: string;
  setApiKey: (key: string) => void;
  videos: VideoData[];
  addVideo: (video: VideoData) => void;
  removeVideo: (videoId: string) => void;
  chatHistories: Record<string, ChatMessage[]>;
  addChatMessage: (videoId: string, message: ChatMessage) => void;
  updateLastAssistantMessage: (videoId: string, content: string) => void;
  setStreamingComplete: (videoId: string) => void;
}

export const AppContext = createContext<AppState | null>(null);

export function useAppStore(): AppState {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppStore must be used within AppProvider');
  }
  return context;
}
