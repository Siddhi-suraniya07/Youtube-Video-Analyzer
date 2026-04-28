import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiYoutube, FiLink, FiLoader, FiArrowLeft, FiMessageSquare,
  FiBook, FiUser, FiClock, FiChevronDown, FiChevronUp,
  FiRefreshCw, FiTrash2, FiAlertCircle
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import { processYouTubeVideo } from '../services/youtube';
import { summarizeVideo } from '../services/groq';
import { useAppStore, VideoData } from '../store/appStore';
import InlineChat from '../components/InlineChat';

const VideoAnalyzerPage: React.FC = () => {
  const { apiKey, videos, addVideo, removeVideo } = useAppStore();
  const [url, setUrl] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeStep, setAnalyzeStep] = useState('');
  const [selectedVideo, setSelectedVideo] = useState<VideoData | null>(null);
  const [summaryType, setSummaryType] = useState('detailed');
  const [showTranscript, setShowTranscript] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!url.trim()) {
      toast.error('Please enter a YouTube URL');
      return;
    }

    if (!apiKey) {
      toast.error('Please set your Groq API key first');
      return;
    }

    const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+/;
    if (!youtubeRegex.test(url.trim())) {
      toast.error('Please enter a valid YouTube URL');
      return;
    }

    setAnalyzing(true);

    try {
      // Step 1: Extract transcript
      setAnalyzeStep('Extracting video transcript...');
      const videoInfo = await processYouTubeVideo(url.trim());

      // Step 2: Generate summary
      setAnalyzeStep('Generating AI summary...');
      const summary = await summarizeVideo(
        apiKey,
        videoInfo.transcript,
        videoInfo.title,
        summaryType,
        videoInfo.channel,
        videoInfo.description,
        videoInfo.hasTranscript
      );

      // Step 3: Save
      setAnalyzeStep('Saving results...');
      const videoData: VideoData = {
        videoId: videoInfo.videoId,
        title: videoInfo.title,
        channel: videoInfo.channel,
        thumbnailUrl: videoInfo.thumbnailUrl,
        description: videoInfo.description,
        transcript: videoInfo.transcript,
        hasTranscript: videoInfo.hasTranscript,
        summary: summary.summary,
        keyPoints: summary.keyPoints,
        topics: summary.topics,
        sentiment: summary.sentiment,
        analyzedAt: new Date().toISOString(),
      };

      addVideo(videoData);
      setSelectedVideo(videoData);
      setUrl('');
      toast.success('Video analyzed successfully!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to analyze video');
    } finally {
      setAnalyzing(false);
      setAnalyzeStep('');
    }
  };

  const handleRegenerate = async () => {
    if (!selectedVideo || !apiKey) return;

    setRegenerating(true);
    try {
      const summary = await summarizeVideo(
        apiKey,
        selectedVideo.transcript,
        selectedVideo.title,
        summaryType,
        selectedVideo.channel,
        selectedVideo.description,
        selectedVideo.hasTranscript
      );

      const updated: VideoData = {
        ...selectedVideo,
        summary: summary.summary,
        keyPoints: summary.keyPoints,
        topics: summary.topics,
        sentiment: summary.sentiment,
      };

      addVideo(updated);
      setSelectedVideo(updated);
      toast.success('Summary regenerated!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to regenerate summary');
    } finally {
      setRegenerating(false);
    }
  };

  const handleDelete = () => {
    if (!selectedVideo) return;
    if (window.confirm('Delete this video analysis?')) {
      removeVideo(selectedVideo.videoId);
      setSelectedVideo(null);
      toast.success('Video deleted');
    }
  };

  const handleSelectVideo = (video: VideoData) => {
    setSelectedVideo(video);
    setShowTranscript(false);
  };

  const sentimentEmoji = (s: string) => {
    if (s === 'positive') return '😊';
    if (s === 'negative') return '😟';
    return '😐';
  };

  // ─── ANALYSIS VIEW ─────────────────────────────────
  if (selectedVideo) {
    return (
      <div className="max-w-4xl mx-auto">
        <button
          onClick={() => setSelectedVideo(null)}
          className="mb-6 flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
        >
          <FiArrowLeft className="w-4 h-4" />
          Back to list
        </button>

        {/* Video Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 overflow-hidden mb-6"
        >
          {/* Thumbnail */}
          <div className="relative aspect-video bg-gray-900">
            <img
              src={selectedVideo.thumbnailUrl}
              alt={selectedVideo.title}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  `https://img.youtube.com/vi/${selectedVideo.videoId}/hqdefault.jpg`;
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4">
              <h1 className="text-xl md:text-2xl font-bold text-white mb-2">
                {selectedVideo.title}
              </h1>
              <div className="flex items-center gap-4 text-gray-300 text-sm">
                <span className="flex items-center gap-1">
                  <FiUser className="w-4 h-4" /> {selectedVideo.channel}
                </span>
                <span className="flex items-center gap-1">
                  <FiClock className="w-4 h-4" />
                  {new Date(selectedVideo.analyzedAt).toLocaleDateString()}
                </span>
                {selectedVideo.sentiment && (
                  <span>{sentimentEmoji(selectedVideo.sentiment)} {selectedVideo.sentiment}</span>
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="p-4 border-b border-white/10 flex flex-wrap gap-3">
            <select
              value={summaryType}
              onChange={(e) => setSummaryType(e.target.value)}
              className="px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white appearance-none cursor-pointer"
            >
              <option value="brief">Brief Summary</option>
              <option value="detailed">Detailed Summary</option>
              <option value="bullet_points">Bullet Points</option>
            </select>

            <button
              onClick={handleRegenerate}
              disabled={regenerating}
              className="flex items-center gap-2 px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white hover:bg-white/20 transition-all disabled:opacity-50"
            >
              <FiRefreshCw className={`w-4 h-4 ${regenerating ? 'animate-spin' : ''}`} />
              {regenerating ? 'Regenerating...' : 'Regenerate'}
            </button>

            <button
              onClick={handleDelete}
              className="flex items-center gap-2 px-4 py-2 bg-red-500/20 border border-red-500/30 rounded-lg text-red-400 hover:bg-red-500/30 transition-all ml-auto"
            >
              <FiTrash2 className="w-4 h-4" /> Delete
            </button>
          </div>
        </motion.div>

        {/* Summary Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 p-6 mb-6"
        >
          <div className="flex items-center gap-2 mb-4">
            <FiBook className="w-5 h-5 text-purple-400" />
            <h2 className="text-lg font-semibold text-white">AI Summary</h2>
          </div>

          <div className="text-gray-300 leading-relaxed whitespace-pre-wrap">
            {selectedVideo.summary}
          </div>

          {/* Key Points */}
          {selectedVideo.keyPoints && selectedVideo.keyPoints.length > 0 && (
            <div className="mt-6">
              <h3 className="text-sm font-medium text-gray-400 mb-3">Key Points</h3>
              <ul className="space-y-2">
                {selectedVideo.keyPoints.map((point, index) => (
                  <motion.li
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="flex items-start gap-3 text-gray-300"
                  >
                    <span className="flex-shrink-0 w-6 h-6 bg-purple-500/20 rounded-full flex items-center justify-center text-xs text-purple-400 font-medium">
                      {index + 1}
                    </span>
                    <span>{point}</span>
                  </motion.li>
                ))}
              </ul>
            </div>
          )}

          {/* Topics */}
          {selectedVideo.topics && selectedVideo.topics.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {selectedVideo.topics.map((topic, i) => (
                <span
                  key={i}
                  className="px-3 py-1 bg-purple-500/20 rounded-full text-xs text-purple-300"
                >
                  {topic}
                </span>
              ))}
            </div>
          )}
        </motion.div>

        {/* Transcript */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 overflow-hidden mb-6"
        >
          {selectedVideo.hasTranscript !== false && selectedVideo.transcript ? (
            <>
              <button
                onClick={() => setShowTranscript(!showTranscript)}
                className="w-full p-6 flex items-center justify-between text-white hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <FiBook className="w-5 h-5 text-gray-400" />
                  <h2 className="text-lg font-semibold">Transcript</h2>
                  <span className="text-xs text-gray-500">
                    ({selectedVideo.transcript.split(' ').filter(Boolean).length} words)
                  </span>
                </div>
                {showTranscript ? <FiChevronUp className="w-5 h-5" /> : <FiChevronDown className="w-5 h-5" />}
              </button>

              <AnimatePresence>
                {showTranscript && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="border-t border-white/10"
                  >
                    <div className="p-6 max-h-96 overflow-y-auto">
                      <p className="text-gray-400 text-sm leading-relaxed whitespace-pre-wrap">
                        {selectedVideo.transcript}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          ) : (
            <div className="p-6">
              <div className="flex items-center gap-2 mb-2">
                <FiBook className="w-5 h-5 text-gray-400" />
                <h2 className="text-lg font-semibold text-white">Transcript</h2>
              </div>
              <div className="p-4 bg-amber-500/10 rounded-xl border border-amber-500/20">
                <p className="text-amber-300 text-sm">
                  ⚠️ This video does not have subtitles/captions available.
                  This is common for music videos, playlists, and some older videos.
                  The summary was generated based on the video title and channel information.
                </p>
              </div>
            </div>
          )}
        </motion.div>

        {/* YouTube Link */}
        <div className="text-center mb-6">
          <a
            href={`https://www.youtube.com/watch?v=${selectedVideo.videoId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-red-400 hover:text-red-300 transition-colors"
          >
            <FiYoutube className="w-5 h-5" /> Watch on YouTube
          </a>
        </div>

        {/* ── INLINE CHATBOT ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <InlineChat video={selectedVideo} />
        </motion.div>
      </div>
    );
  }

  // ─── MAIN LIST VIEW ─────────────────────────────────
  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Analyze Video</h1>
        <p className="text-gray-400">Paste a YouTube URL to get AI-powered analysis and chat</p>
      </div>

      {/* URL Input */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 p-6 mb-8"
      >
        <form onSubmit={handleAnalyze} className="space-y-4">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FiLink className="h-5 w-5 text-gray-500" />
            </div>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
              disabled={analyzing}
            />
          </div>

          <div className="flex gap-3">
            <select
              value={summaryType}
              onChange={(e) => setSummaryType(e.target.value)}
              className="px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white appearance-none"
              disabled={analyzing}
            >
              <option value="brief">Brief</option>
              <option value="detailed">Detailed</option>
              <option value="bullet_points">Bullet Points</option>
            </select>

            <motion.button
              type="submit"
              disabled={analyzing || !url.trim() || !apiKey}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className={`flex-1 py-3 px-4 rounded-xl font-medium transition-all flex items-center justify-center gap-2 ${
                analyzing || !url.trim() || !apiKey
                  ? 'bg-gray-600 cursor-not-allowed text-gray-400'
                  : 'bg-gradient-to-r from-red-500 to-purple-500 hover:from-red-600 hover:to-purple-600 shadow-lg shadow-purple-500/25'
              }`}
            >
              {analyzing ? (
                <>
                  <FiLoader className="w-5 h-5 animate-spin" /> Analyzing...
                </>
              ) : (
                <>
                  <FiYoutube className="w-5 h-5" /> Analyze Video
                </>
              )}
            </motion.button>
          </div>

          {!apiKey && (
            <div className="flex items-center gap-2 text-amber-400 text-sm mt-2">
              <FiAlertCircle className="w-4 h-4" />
              Please set your Groq API key first (Settings page)
            </div>
          )}
        </form>

        {/* Progress */}
        <AnimatePresence>
          {analyzing && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 p-4 bg-purple-500/10 rounded-xl border border-purple-500/20"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
                <div>
                  <p className="text-white font-medium">{analyzeStep}</p>
                  <p className="text-gray-400 text-xs mt-1">This may take 15-60 seconds...</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Previously Analyzed Videos */}
      {videos.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold text-white mb-4">
            Previously Analyzed ({videos.length})
          </h2>
          <div className="grid gap-4">
            {videos.map((video, index) => (
              <motion.div
                key={video.videoId}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => handleSelectVideo(video)}
                className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 p-4 cursor-pointer hover:bg-white/15 hover:border-white/30 transition-all group"
              >
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-40 h-24 rounded-lg overflow-hidden bg-gray-800">
                    <img
                      src={`https://img.youtube.com/vi/${video.videoId}/mqdefault.jpg`}
                      alt={video.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-white font-medium mb-1 truncate group-hover:text-purple-300 transition-colors">
                      {video.title}
                    </h3>
                    <div className="flex items-center gap-3 text-sm text-gray-400 mb-2">
                      <span className="flex items-center gap-1">
                        <FiUser className="w-3 h-3" /> {video.channel}
                      </span>
                      <span className="flex items-center gap-1">
                        <FiClock className="w-3 h-3" />
                        {new Date(video.analyzedAt).toLocaleDateString()}
                      </span>
                      {video.hasTranscript === false && (
                        <span className="px-2 py-0.5 bg-amber-500/20 rounded text-xs text-amber-400">
                          No transcript
                        </span>
                      )}
                    </div>
                    <p className="text-gray-400 text-sm line-clamp-2">{video.summary}</p>
                  </div>
                  <div className="flex-shrink-0 flex items-center">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectVideo(video);
                      }}
                      className="p-2 bg-purple-500/20 hover:bg-purple-500/30 rounded-lg text-purple-400 transition-colors"
                      title="View video"
                    >
                      <FiMessageSquare className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {videos.length === 0 && !analyzing && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-16"
        >
          <FiYoutube className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h3 className="text-xl font-medium text-gray-400 mb-2">No videos analyzed yet</h3>
          <p className="text-gray-500">Paste a YouTube URL above to get started</p>
        </motion.div>
      )}
    </div>
  );
};

export default VideoAnalyzerPage;
