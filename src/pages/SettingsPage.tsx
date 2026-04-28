import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { FiKey, FiTrash2, FiInfo, FiExternalLink, FiDatabase } from 'react-icons/fi';
import ApiKeySetup from '../components/ApiKeySetup';
import { useAppStore } from '../store/appStore';
import toast from 'react-hot-toast';

const SettingsPage: React.FC = () => {
  const { apiKey, setApiKey, videos, removeVideo } = useAppStore();
  const [showKey, setShowKey] = useState(false);

  const handleClearAll = () => {
    if (window.confirm('This will delete all analyzed videos and chat history. Continue?')) {
      videos.forEach((v) => removeVideo(v.videoId));
      toast.success('All data cleared');
    }
  };

  const handleClearApiKey = () => {
    if (window.confirm('Remove your API key?')) {
      setApiKey('');
      toast.success('API key removed');
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Settings</h1>
        <p className="text-gray-400">Configure your YouTube Video Analyzer</p>
      </div>

      {/* API Key Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <FiKey className="w-5 h-5 text-amber-400" />
          Groq API Key
        </h2>

        {apiKey ? (
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-white font-medium">API Key Configured</p>
                <p className="text-gray-400 text-sm mt-1">
                  {showKey ? apiKey : `${apiKey.substring(0, 8)}${'*'.repeat(20)}${apiKey.substring(apiKey.length - 4)}`}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowKey(!showKey)}
                  className="px-3 py-1.5 bg-white/10 border border-white/20 rounded-lg text-sm text-gray-300 hover:text-white transition-colors"
                >
                  {showKey ? 'Hide' : 'Show'}
                </button>
                <button
                  onClick={handleClearApiKey}
                  className="px-3 py-1.5 bg-red-500/20 border border-red-500/30 rounded-lg text-sm text-red-400 hover:bg-red-500/30 transition-colors"
                >
                  Remove
                </button>
              </div>
            </div>
            <div className="p-3 bg-green-500/10 rounded-lg border border-green-500/20">
              <p className="text-green-400 text-sm">✅ Ready to analyze videos</p>
            </div>
          </div>
        ) : (
          <ApiKeySetup />
        )}
      </motion.div>

      {/* Model Info */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 p-6 mb-8"
      >
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <FiInfo className="w-5 h-5 text-blue-400" />
          AI Configuration
        </h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between py-2 border-b border-white/10">
            <span className="text-gray-400">LLM Provider</span>
            <span className="text-white font-medium">Groq</span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-white/10">
            <span className="text-gray-400">Model</span>
            <span className="text-white font-medium">Llama 3.3 70B</span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-white/10">
            <span className="text-gray-400">Max Transcript Length</span>
            <span className="text-white font-medium">12,000 characters</span>
          </div>
          <div className="flex items-center justify-between py-2">
            <span className="text-gray-400">Streaming</span>
            <span className="text-green-400 font-medium">Enabled</span>
          </div>
        </div>
        <div className="mt-4 p-3 bg-blue-500/10 rounded-lg border border-blue-500/20">
          <p className="text-blue-300 text-sm">
            Using Groq for ultra-fast LLM inference.{' '}
            <a
              href="https://groq.com"
              target="_blank"
              rel="noopener noreferrer"
              className="underline inline-flex items-center gap-1"
            >
              Learn more <FiExternalLink className="w-3 h-3" />
            </a>
          </p>
        </div>
      </motion.div>

      {/* Data Management */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 p-6 mb-8"
      >
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <FiDatabase className="w-5 h-5 text-purple-400" />
          Data Management
        </h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between py-2 border-b border-white/10">
            <span className="text-gray-400">Analyzed Videos</span>
            <span className="text-white font-medium">{videos.length}</span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-white/10">
            <span className="text-gray-400">Storage</span>
            <span className="text-white font-medium">Local Browser</span>
          </div>
        </div>
        <button
          onClick={handleClearAll}
          className="mt-4 flex items-center gap-2 px-4 py-2 bg-red-500/20 border border-red-500/30 rounded-lg text-red-400 hover:bg-red-500/30 transition-colors"
        >
          <FiTrash2 className="w-4 h-4" />
          Clear All Data
        </button>
      </motion.div>

      {/* How It Works */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 rounded-2xl border border-white/10 p-6"
      >
        <h2 className="text-lg font-semibold text-white mb-4">How It Works</h2>
        <div className="space-y-4">
          {[
            { step: '1', title: 'Paste URL', desc: 'Enter any YouTube video URL' },
            { step: '2', title: 'Extract Transcript', desc: 'Automatically fetches video captions/subtitles' },
            { step: '3', title: 'AI Analysis', desc: 'Groq LLM generates summary, key points, and topics' },
            { step: '4', title: 'Chat', desc: 'Ask questions about the video content' },
          ].map((item) => (
            <div key={item.step} className="flex items-start gap-3">
              <div className="w-8 h-8 bg-purple-500/20 rounded-full flex items-center justify-center text-purple-400 font-bold text-sm flex-shrink-0">
                {item.step}
              </div>
              <div>
                <p className="text-white font-medium">{item.title}</p>
                <p className="text-gray-400 text-sm">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
};

export default SettingsPage;
