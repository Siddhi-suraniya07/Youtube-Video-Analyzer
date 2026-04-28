import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiSend, FiUser, FiCpu, FiX, FiMaximize2, FiMinimize2 } from 'react-icons/fi';
import { streamChat } from '../services/groq';
import { useAppStore, VideoData, ChatMessage } from '../store/appStore';
import toast from 'react-hot-toast';
import { v4 as uuidv4 } from 'uuid';

interface ChatPanelProps {
  video: VideoData;
  isOpen: boolean;
  onClose: () => void;
}

const ChatPanel: React.FC<ChatPanelProps> = ({ video, isOpen, onClose }) => {
  const { apiKey, chatHistories, addChatMessage, updateLastAssistantMessage, setStreamingComplete } = useAppStore();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const messages = chatHistories[video.videoId] || [];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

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

    // Add placeholder assistant message for streaming
    const assistantMsgId = uuidv4();
    const assistantPlaceholder: ChatMessage = {
      id: assistantMsgId,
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
    'What are the key takeaways?',
    'Explain the main concept discussed',
    'What examples were given?',
    'What is the conclusion?',
  ];

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className={`fixed ${
          isExpanded
            ? 'inset-4 md:inset-10'
            : 'bottom-4 right-4 w-[95vw] h-[70vh] md:w-[480px] md:h-[650px]'
        } bg-gray-900/95 backdrop-blur-xl rounded-2xl border border-white/20 shadow-2xl shadow-purple-500/10 flex flex-col z-50 transition-all duration-300`}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-white/10 bg-gradient-to-r from-purple-500/20 to-blue-500/20 rounded-t-2xl">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
              <FiCpu className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="text-white font-medium text-sm">Video Chat</h3>
              <p className="text-gray-400 text-xs truncate max-w-[250px]">{video.title}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-gray-400 hover:text-white"
            >
              {isExpanded ? <FiMinimize2 className="w-4 h-4" /> : <FiMaximize2 className="w-4 h-4" />}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-gray-400 hover:text-white"
            >
              <FiX className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 && (
            <div className="text-center py-8">
              <div className="w-12 h-12 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <FiCpu className="w-6 h-6 text-purple-400" />
              </div>
              <p className="text-gray-400 mb-2 font-medium">Ask me anything about this video!</p>
              <p className="text-gray-500 text-xs mb-6">I've analyzed the full transcript and can answer detailed questions.</p>
              <div className="grid grid-cols-2 gap-2">
                {suggestedQuestions.map((question, index) => (
                  <button
                    key={index}
                    onClick={() => handleSuggestionClick(question)}
                    className="p-2.5 text-xs text-left bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-gray-400 hover:text-white transition-all"
                  >
                    {question}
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
                <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full flex items-center justify-center">
                  <FiCpu className="w-4 h-4 text-white" />
                </div>
              )}

              <div
                className={`max-w-[80%] p-3 rounded-2xl ${
                  message.role === 'user'
                    ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-br-md'
                    : 'bg-white/10 text-gray-200 rounded-bl-md'
                }`}
              >
                {message.content ? (
                  <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.content}</p>
                ) : (
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                )}
              </div>

              {message.role === 'user' && (
                <div className="flex-shrink-0 w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                  <FiUser className="w-4 h-4 text-white" />
                </div>
              )}
            </motion.div>
          ))}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <form onSubmit={handleSubmit} className="p-4 border-t border-white/10">
          <div className="flex gap-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about the video..."
              disabled={loading}
              className="flex-1 px-4 py-2.5 bg-white/5 border border-white/20 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all text-sm"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className={`p-2.5 rounded-xl transition-all ${
                loading || !input.trim()
                  ? 'bg-gray-600 cursor-not-allowed'
                  : 'bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600'
              }`}
            >
              <FiSend className="w-5 h-5 text-white" />
            </button>
          </div>
        </form>
      </motion.div>
    </AnimatePresence>
  );
};

export default ChatPanel;
