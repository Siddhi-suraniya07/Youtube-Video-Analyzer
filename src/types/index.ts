export interface Video {
  id: number;
  video_id: string;
  title: string;
  channel: string;
  duration: number;
  thumbnail_url: string;
  summary: string;
  key_points: string[];
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  tool_used?: string;
}

export interface ChatSession {
  session_id: string;
  started_at: string;
  message_count: number;
}

export interface Summary {
  summary: string;
  key_points: string[];
  topics?: string[];
  sentiment?: string;
}

export interface StudyGuide {
  overview: string;
  key_concepts: Array<{
    term: string;
    definition: string;
  }>;
  main_points: string[];
  quiz_questions: Array<{
    question: string;
    answer: string;
  }>;
  further_reading: string[];
}

export interface SearchResult {
  content: string;
  metadata: {
    video_id: string;
    title: string;
    chunk_index: number;
  };
  similarity: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
