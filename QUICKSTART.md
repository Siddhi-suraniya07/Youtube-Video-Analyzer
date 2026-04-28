# 🚀 Quick Start Guide

## Prerequisites

- **Node.js** 18+ installed
- **Groq API Key** (free at [console.groq.com](https://console.groq.com))

## Step 1: Get Your Free Groq API Key

1. Go to [https://console.groq.com/keys](https://console.groq.com/keys)
2. Sign up for a free account (no credit card needed)
3. Click "Create API Key"
4. Copy the key (starts with `gsk_`)

## Step 2: Install & Run

```bash
# Install dependencies
npm install

# Start the app
npm run dev
```

Open http://localhost:5173 in your browser.

## Step 3: Configure API Key

1. Click **Settings** in the navigation bar
2. Paste your Groq API key
3. Click **Save & Continue**

## Step 4: Analyze a Video

1. Click **Analyze** in the navigation bar
2. Paste any YouTube video URL
3. Wait 15-60 seconds for the AI to analyze
4. Read the summary and key points
5. Click **Chat about this Video** to ask questions

## Example Videos to Try

These videos have good subtitles and work well:
- TED Talks
- Educational channels (Kurzgesagt, Veritasium, etc.)
- Tech conference presentations
- Podcast clips with captions

## Troubleshooting

### "Could not extract transcript"
The video might not have subtitles. Try a video that has English captions enabled.

### "Invalid API key"
Double-check your Groq API key. It should start with `gsk_`.

### Slow analysis
First analysis may take longer. Groq's free tier has rate limits.

### Chat not working
Make sure your API key is valid and you have remaining quota.

## Project Structure

```
src/
├── components/         # UI Components
│   ├── Layout.tsx     # Main layout with navigation
│   ├── ApiKeySetup.tsx # API key configuration
│   ├── ChatPanel.tsx  # Chat interface
│   └── ...
├── pages/             # Pages
│   ├── HomePage.tsx   # Landing page
│   ├── VideoAnalyzerPage.tsx  # Main analysis page
│   └── SettingsPage.tsx  # Settings
├── services/          # API services
│   ├── youtube.ts    # YouTube transcript extraction
│   └── groq.ts      # Groq LLM API calls
└── store/            # State management
    ├── appStore.ts   # Store types
    └── AppProvider.tsx # State provider
```

## How It Works

1. **Transcript Extraction**: Fetches video captions directly from YouTube
2. **AI Summarization**: Sends transcript to Groq LLM for analysis
3. **Chat**: Uses video content as context for answering questions
4. **Storage**: All data stored locally in your browser (localStorage)

## API Used

- **Groq API**: Ultra-fast LLM inference (Llama 3.3 70B)
- **YouTube**: Caption/transcript extraction (no API key needed)
- **noembed**: Video metadata (no API key needed)
