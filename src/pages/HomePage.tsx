import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiYoutube, FiArrowRight } from 'react-icons/fi';
import { useAppStore } from '../store/appStore';

const HomePage: React.FC = () => {
  const { videos } = useAppStore();

  const features = [
    {
      icon: '🎥',
      title: 'Any YouTube Video',
      description: 'Works with music videos, podcasts, tutorials, vlogs, playlists — any YouTube link',
    },
    {
      icon: '📝',
      title: 'Smart Summaries',
      description: 'AI generates short summaries, key points, and topics from video content',
    },
    {
      icon: '💬',
      title: 'Chat About Videos',
      description: 'Ask questions and get answers — even about music videos without subtitles',
    },
    {
      icon: '⚡',
      title: 'Ultra Fast',
      description: 'Powered by Groq for lightning-fast AI inference in seconds',
    },
    {
      icon: '🔒',
      title: 'Private & Local',
      description: 'API key stored in browser only — no server, no tracking',
    },
    {
      icon: '🎵',
      title: 'Music Videos Too',
      description: 'Recognizes artists, songs, and playlists from titles even without captions',
    },
  ];

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center">
      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="text-center mb-16"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, delay: 0.2 }}
          className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-r from-red-500 via-purple-500 to-blue-500 rounded-3xl mb-8 shadow-2xl shadow-purple-500/30"
        >
          <FiYoutube className="w-10 h-10 text-white" />
        </motion.div>

        <h1 className="text-5xl md:text-7xl font-bold mb-6">
          <span className="bg-gradient-to-r from-red-400 via-purple-400 to-blue-400 bg-clip-text text-transparent">
            YouTube Video
          </span>
          <br />
          <span className="text-white">Analyzer</span>
        </h1>

        <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-8">
          Paste any YouTube link → Get an AI summary → Chat about it.
          <br />
          Works with music videos, tutorials, podcasts, and more.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link to="/analyze">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="px-8 py-4 bg-gradient-to-r from-red-500 to-purple-500 rounded-xl text-white font-semibold text-lg shadow-lg shadow-purple-500/25 hover:shadow-xl transition-all flex items-center gap-2"
            >
              <FiYoutube className="w-5 h-5" /> Start Analyzing
              <FiArrowRight className="w-5 h-5" />
            </motion.button>
          </Link>
        </div>

        {/* Quick Stats */}
        {videos.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-8 flex items-center justify-center gap-6 text-gray-400"
          >
            <span>{videos.length} video{videos.length !== 1 ? 's' : ''} analyzed</span>
            <span>•</span>
            <Link
              to="/analyze"
              className="text-purple-400 hover:text-purple-300 transition-colors"
            >
              View all →
            </Link>
          </motion.div>
        )}
      </motion.div>

      {/* Features */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="w-full max-w-5xl"
      >
        <h2 className="text-2xl font-bold text-white text-center mb-8">Features</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 + index * 0.1 }}
              whileHover={{ y: -5 }}
              className="p-6 bg-white/5 backdrop-blur-lg rounded-2xl border border-white/10 hover:border-white/20 transition-all"
            >
              <div className="text-4xl mb-4">{feature.icon}</div>
              <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
              <p className="text-gray-400 text-sm">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* How it works */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
        className="w-full max-w-3xl mt-20"
      >
        <h2 className="text-2xl font-bold text-white text-center mb-8">How It Works</h2>
        <div className="flex flex-col md:flex-row items-center justify-between gap-8">
          {[
            { emoji: '📋', label: 'Paste URL', desc: 'Any YouTube link' },
            { emoji: '📄', label: 'Extract', desc: 'Transcript or metadata' },
            { emoji: '🤖', label: 'AI Analyze', desc: 'Groq summarizes' },
            { emoji: '💬', label: 'Chat', desc: 'Ask anything' },
          ].map((step, i) => (
            <React.Fragment key={step.label}>
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 1.1 + i * 0.15 }}
                className="text-center"
              >
                <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-2 text-3xl">
                  {step.emoji}
                </div>
                <div className="text-white font-medium">{step.label}</div>
                <div className="text-gray-500 text-sm">{step.desc}</div>
              </motion.div>
              {i < 3 && (
                <div className="text-gray-600 text-2xl hidden md:block">→</div>
              )}
            </React.Fragment>
          ))}
        </div>
      </motion.div>
    </div>
  );
};

export default HomePage;
