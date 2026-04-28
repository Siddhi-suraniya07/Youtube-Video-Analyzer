import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiKey, FiExternalLink, FiCheck, FiAlertCircle, FiEye, FiEyeOff } from 'react-icons/fi';
import { testApiKey } from '../services/groq';
import { useAppStore } from '../store/appStore';
import toast from 'react-hot-toast';

interface ApiKeySetupProps {
  onComplete?: () => void;
}

const ApiKeySetup: React.FC<ApiKeySetupProps> = ({ onComplete }) => {
  const { apiKey, setApiKey } = useAppStore();
  const [inputKey, setInputKey] = useState(apiKey);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [isValid, setIsValid] = useState<boolean | null>(apiKey ? null : null);

  const handleTest = async () => {
    if (!inputKey.trim()) {
      toast.error('Please enter an API key');
      return;
    }

    setTesting(true);
    try {
      const valid = await testApiKey(inputKey.trim());
      if (valid) {
        setApiKey(inputKey.trim());
        setIsValid(true);
        toast.success('API key is valid! You can now analyze videos.');
        onComplete?.();
      } else {
        setIsValid(false);
        toast.error('Invalid API key. Please check and try again.');
      }
    } catch {
      setIsValid(false);
      toast.error('Failed to validate API key');
    } finally {
      setTesting(false);
    }
  };

  const handleSave = () => {
    if (!inputKey.trim()) {
      toast.error('Please enter an API key');
      return;
    }
    setApiKey(inputKey.trim());
    setIsValid(true);
    toast.success('API key saved!');
    onComplete?.();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-lg mx-auto"
    >
      <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 p-8">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-gradient-to-r from-amber-500 to-orange-500 rounded-2xl mb-4">
            <FiKey className="w-7 h-7 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Setup Groq API Key</h2>
          <p className="text-gray-400 text-sm">
            Enter your Groq API key to enable AI-powered video analysis
          </p>
        </div>

        {/* Steps */}
        <div className="bg-white/5 rounded-xl p-4 mb-6 border border-white/10">
          <p className="text-gray-300 text-sm font-medium mb-3">How to get your API key:</p>
          <ol className="text-gray-400 text-sm space-y-2">
            <li className="flex items-start gap-2">
              <span className="text-purple-400 font-bold">1.</span>
              Go to{' '}
              <a
                href="https://console.groq.com/keys"
                target="_blank"
                rel="noopener noreferrer"
                className="text-purple-400 hover:text-purple-300 inline-flex items-center gap-1"
              >
                console.groq.com/keys
                <FiExternalLink className="w-3 h-3" />
              </a>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-400 font-bold">2.</span>
              Sign up for a free account (no credit card needed)
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-400 font-bold">3.</span>
              Create a new API key and copy it
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-400 font-bold">4.</span>
              Paste it below
            </li>
          </ol>
        </div>

        {/* API Key Input */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Groq API Key
            </label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={inputKey}
                onChange={(e) => {
                  setInputKey(e.target.value);
                  setIsValid(null);
                }}
                placeholder="gsk_..."
                className="w-full px-4 py-3 pr-12 bg-white/5 border border-white/20 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all font-mono text-sm"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors"
              >
                {showKey ? <FiEyeOff className="w-5 h-5" /> : <FiEye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Validation Status */}
          <AnimatePresence>
            {isValid === true && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="flex items-center gap-2 text-green-400 text-sm"
              >
                <FiCheck className="w-4 h-4" />
                API key is valid and saved
              </motion.div>
            )}
            {isValid === false && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="flex items-center gap-2 text-red-400 text-sm"
              >
                <FiAlertCircle className="w-4 h-4" />
                Invalid API key - please check and try again
              </motion.div>
            )}
          </AnimatePresence>

          {/* Buttons */}
          <div className="flex gap-3">
            <button
              onClick={handleTest}
              disabled={testing || !inputKey.trim()}
              className={`flex-1 py-3 px-4 rounded-xl font-medium transition-all flex items-center justify-center gap-2 ${
                testing || !inputKey.trim()
                  ? 'bg-gray-600 cursor-not-allowed text-gray-400'
                  : 'bg-white/10 border border-white/20 text-white hover:bg-white/20'
              }`}
            >
              {testing ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Testing...
                </>
              ) : (
                'Test Key'
              )}
            </button>
            <button
              onClick={handleSave}
              disabled={!inputKey.trim()}
              className={`flex-1 py-3 px-4 rounded-xl font-medium transition-all ${
                !inputKey.trim()
                  ? 'bg-gray-600 cursor-not-allowed text-gray-400'
                  : 'bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white shadow-lg shadow-purple-500/25'
              }`}
            >
              Save & Continue
            </button>
          </div>
        </div>

        {/* Note */}
        <p className="text-gray-500 text-xs text-center mt-6">
          Your API key is stored locally in your browser and never sent to our servers.
        </p>
      </div>
    </motion.div>
  );
};

export default ApiKeySetup;
