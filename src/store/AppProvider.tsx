import React, { useState, useCallback, useEffect } from 'react';
import { AppContext, VideoData, ChatMessage } from './appStore';

const STORAGE_KEY_API = 'yt_analyzer_api_key';
const STORAGE_KEY_VIDEOS = 'yt_analyzer_videos';
const STORAGE_KEY_CHATS = 'yt_analyzer_chats';

// Default API key pre-configured for instant use
const DEFAULT_API_KEY = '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';

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const stored = localStorage.getItem(key);
    if (stored === null) return fallback;
    return JSON.parse(stored);
  } catch {
    return fallback;
  }
}

function saveToStorage(key: string, value: any) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or unavailable
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Clear any cached empty key so the default always works
  const stored = loadFromStorage<string>(STORAGE_KEY_API, '');
  if (!stored && DEFAULT_API_KEY) {
    saveToStorage(STORAGE_KEY_API, DEFAULT_API_KEY);
  }

  const [apiKey, setApiKeyState] = useState<string>(() => {
    const key = loadFromStorage<string>(STORAGE_KEY_API, '');
    return key || DEFAULT_API_KEY;
  });
  const [videos, setVideos] = useState<VideoData[]>(() => loadFromStorage(STORAGE_KEY_VIDEOS, []));
  const [chatHistories, setChatHistories] = useState<Record<string, ChatMessage[]>>(() =>
    loadFromStorage(STORAGE_KEY_CHATS, {})
  );

  // Persist to localStorage on changes
  useEffect(() => {
    if (apiKey) {
      saveToStorage(STORAGE_KEY_API, apiKey);
    }
  }, [apiKey]);

  useEffect(() => {
    saveToStorage(STORAGE_KEY_VIDEOS, videos);
  }, [videos]);

  useEffect(() => {
    // Don't persist streaming messages
    const cleaned: Record<string, ChatMessage[]> = {};
    for (const [key, msgs] of Object.entries(chatHistories)) {
      cleaned[key] = msgs.filter((m) => !m.isStreaming);
    }
    saveToStorage(STORAGE_KEY_CHATS, cleaned);
  }, [chatHistories]);

  const setApiKey = useCallback((key: string) => {
    setApiKeyState(key);
  }, []);

  const addVideo = useCallback((video: VideoData) => {
    setVideos((prev) => {
      const filtered = prev.filter((v) => v.videoId !== video.videoId);
      return [video, ...filtered];
    });
  }, []);

  const removeVideo = useCallback((videoId: string) => {
    setVideos((prev) => prev.filter((v) => v.videoId !== videoId));
    setChatHistories((prev) => {
      const next = { ...prev };
      delete next[videoId];
      return next;
    });
  }, []);

  const addChatMessage = useCallback((videoId: string, message: ChatMessage) => {
    setChatHistories((prev) => ({
      ...prev,
      [videoId]: [...(prev[videoId] || []), message],
    }));
  }, []);

  const updateLastAssistantMessage = useCallback((videoId: string, content: string) => {
    setChatHistories((prev) => {
      const history = prev[videoId] || [];
      const lastMsg = history[history.length - 1];
      if (lastMsg && lastMsg.role === 'assistant') {
        const updated = { ...lastMsg, content };
        return {
          ...prev,
          [videoId]: [...history.slice(0, -1), updated],
        };
      }
      return prev;
    });
  }, []);

  const setStreamingComplete = useCallback((videoId: string) => {
    setChatHistories((prev) => {
      const history = prev[videoId] || [];
      const updated = history.map((m) => (m.isStreaming ? { ...m, isStreaming: false } : m));
      return { ...prev, [videoId]: updated };
    });
  }, []);

  return (
    <AppContext.Provider
      value={{
        apiKey,
        setApiKey,
        videos,
        addVideo,
        removeVideo,
        chatHistories,
        addChatMessage,
        updateLastAssistantMessage,
        setStreamingComplete,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};
