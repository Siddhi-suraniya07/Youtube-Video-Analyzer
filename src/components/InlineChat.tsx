import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FiSend, FiUser, FiCpu, FiLoader, FiMessageSquare } from 'react-icons/fi';
import { streamChat } from '../services/groq';
import { useAppStore, VideoData, ChatMessage } from '../store/appStore';
import toast from 'react-hot-toast';
import { v4 as uuidv4 } from 'uuid';

interface InlineChatProps {
  video: VideoData;
}

const InlineChat: React.FC<InlineChatProps> = ({ video }) => {
  const {
    apiKey,
    chatHistories,
    addChatMessage,
    updateLastAssistantMessage,
    setStreamingComplete,
  } = useAppStore();

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const messages = chatHistories[video.videoId] || [];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading || !apiKey) return;

    const userMessage: ChatMessage = {
      id: uuidv4(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
    };

    addChatMessage(video.videoId, userMessage);
    setInput('');
    setLoading(true);

    // Add placeholder for streaming response
    const assistantPlaceholder: ChatMessage = {
      id: uuidv4(),
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      isStreaming: true,
    };
    addChatMessage(video.videoId, assistantPlaceholder);

    const historyForApi = messages.map((m) => ({ role: m.role, content: m.content }));

    try {
      let fullContent = '';
      await streamChat(
        apiKey,
        userMessage.content,
        video.transcript,
        video.title,
        video.summary,
        video.channel,
        video.hasTranscript ?? true,
        historyForApi,
        (chunk) => {
          fullContent += chunk;
          updateLastAssistantMessage(video.videoId, fullContent);
        },
        () => {
          setStreamingComplete(video.videoId);
        },
        (error) => {
          toast.error(`Chat error: ${error}`);
          setStreamingComplete(video.videoId);
        }
      );
    } catch (error: any) {
      toast.error(error.message || 'Failed to get response');
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestionClick = (question: string) => {
    setInput(question);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const suggestedQuestions = [
    'What is this video about?',
    'Summarize the main points',
    'Who is the creator or artist?',
    'What genre or topic is this?',
    'Tell me something interesting',
    'What is the key takeaway?',
  ];

  return (
    <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 overflow-hidden">
      {/* Chat Header */}
      <div className="p-5 border-b border-white/10 bg-gradient-to-r from-purple-500/15 to-blue-500/15">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-blue-500 rounded-xl flex items-center justify-center">
            <FiMessageSquare className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">Chat about this Video</h2>
            <p className="text-gray-400 text-sm">Ask anything — the AI knows the video content</p>
          </div>
          {messages.length > 0 && (
            <span className="ml-auto px-3 py-1 bg-purple-500/20 rounded-full text-xs text-purple-300">
              {messages.length} messages
            </span>
          )}
        </div>
      </div>

      {/* Messages Area */}
      <div className="h-[420px] overflow-y-auto p-5 space-y-4">
        {messages.length === 0 && (
          <div className="text-center py-8">
            <div className="w-14 h-14 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <FiCpu className="w-7 h-7 text-purple-400" />
            </div>
            <p className="text-gray-300 font-medium mb-1">Ready to chat!</p>
            <p className="text-gray-500 text-sm mb-6">
              I've analyzed &quot;{video.title}&quot; — ask me anything about it.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-lg mx-auto">
              {suggestedQuestions.map((question, index) => (
                <button
                  key={index}
                  onClick={() => handleSuggestionClick(question)}
                  className="p-3 text-xs text-left bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-gray-400 hover:text-white transition-all"
                >
                  💡 {question}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message) => (
          <motion.div
            key={message.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {message.role === 'assistant' && (
              <div className="flex-shrink-0 w-9 h-9 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full flex items-center justify-center mt-1">
                <FiCpu className="w-4 h-4 text-white" />
              </div>
            )}

            <div
              className={`max-w-[80%] p-4 rounded-2xl ${
                message.role === 'user'
                  ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-br-md'
                  : 'bg-white/10 text-gray-200 rounded-bl-md border border-white/10'
              }`}
            >
              {message.content ? (
                <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.content}</p>
              ) : (
                <div className="flex items-center gap-2">
                  <FiLoader className="w-4 h-4 text-purple-400 animate-spin" />
                  <span className="text-gray-400 text-sm">Thinking...</span>
                </div>
              )}
            </div>

            {message.role === 'user' && (
              <div className="flex-shrink-0 w-9 h-9 bg-white/20 rounded-full flex items-center justify-center mt-1">
                <FiUser className="w-4 h-4 text-white" />
              </div>
            )}
          </motion.div>
        ))}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-white/10 bg-white/5">
        <div className="flex gap-3">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your question about this video..."
            disabled={loading}
            className="flex-1 px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all text-sm"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className={`px-5 py-3 rounded-xl font-medium transition-all flex items-center gap-2 ${
              loading || !input.trim()
                ? 'bg-gray-600 cursor-not-allowed text-gray-400'
                : 'bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white shadow-lg shadow-purple-500/20'
            }`}
          >
            {loading ? (
              <FiLoader className="w-5 h-5 animate-spin" />
            ) : (
              <FiSend className="w-5 h-5" />
            )}
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>
        <p className="text-gray-500 text-xs mt-2 text-center">
          AI responses based on video content • Streaming for real-time answers
        </p>
      </form>
    </div>
  );
};

export default InlineChat;
