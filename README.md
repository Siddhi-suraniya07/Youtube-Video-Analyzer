# YouTube Video Analyzer 🎥🤖

An AI-powered YouTube video analyzer that extracts transcripts, generates intelligent summaries, and enables interactive chat about video content. Built with React, TypeScript, and Groq's ultra-fast LLM API.

## ✨ Features

- **🎥 Video Analysis**: Paste any YouTube URL to extract and analyze content
- **📝 Smart Summaries**: Multiple summary types (Brief, Detailed, Bullet Points)
- **💬 Interactive Chat**: Ask questions about videos and get AI-powered answers
- **⚡ Ultra Fast**: Powered by Groq for lightning-fast AI inference
- **🔒 Private**: API key stored locally, data never leaves your browser
- **💾 Persistent**: Analyzed videos saved in localStorage

## 🛠️ Tech Stack

| Technology | Purpose |
|-----------|---------|
| **React 19** | UI framework |
| **TypeScript** | Type safety |
| **Vite** | Build tool |
| **Tailwind CSS** | Styling |
| **Framer Motion** | Animations |
| **Groq API** | LLM inference (Llama 3.3 70B) |
| **YouTube API** | Transcript extraction |

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- Groq API key (free at [console.groq.com](https://console.groq.com))

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

### Configuration

1. Open http://localhost:5173
2. Go to Settings
3. Enter your Groq API key
4. Start analyzing videos!

## 📁 Project Structure

```
src/
├── components/
│   ├── Layout.tsx          # App layout with navigation
│   ├── ApiKeySetup.tsx     # API key configuration
│   └── ChatPanel.tsx       # Chat interface
├── pages/
│   ├── HomePage.tsx        # Landing page
│   ├── VideoAnalyzerPage.tsx  # Main analysis page
│   └── SettingsPage.tsx    # Settings
├── services/
│   ├── youtube.ts          # YouTube transcript extraction
│   └── groq.ts            # Groq LLM API integration
├── store/
│   ├── appStore.ts         # State types and context
│   └── AppProvider.tsx     # State management
└── App.tsx                 # Root component
```

## 🔧 How It Works

### 1. Transcript Extraction
- Fetches video page from YouTube
- Extracts caption track URLs from the page
- Downloads and parses caption data (JSON3 format)
- Falls back to alternative methods if needed

### 2. AI Summarization
- Sends transcript to Groq's Llama 3.3 70B model
- Generates structured summary with key points
- Supports multiple summary types
- Handles long transcripts with chunking

### 3. Interactive Chat
- Uses video transcript as context
- Maintains conversation history
- Streams responses for better UX
- Supports follow-up questions

### 4. Data Storage
- API key: localStorage
- Videos: localStorage
- Chat history: localStorage
- No server-side storage needed

## 📡 API Integration

### Groq API
- Model: Llama 3.3 70B Versatile
- Streaming: Enabled
- Max tokens: 4096
- Temperature: 0.7 (chat), 0.3 (summarization)

### YouTube
- Transcript: Direct caption API
- Metadata: noembed service
- No API key required

## 🎨 UI Components

### VideoAnalyzerPage
- URL input with validation
- Summary type selector
- Analysis progress indicator
- Video display with thumbnail
- Summary and key points
- Transcript viewer
- Chat panel trigger

### ChatPanel
- Floating chat window
- Expandable/collapsible
- Suggested questions
- Streaming responses
- Message history
- Typing indicators

### SettingsPage
- API key management
- Model configuration
- Data management
- Clear data option

## 🔒 Privacy

- API key stored only in browser localStorage
- No data sent to external servers (except Groq API for AI)
- All video data processed client-side
- No analytics or tracking

## 🚀 Build for Production

```bash
npm run build
```

Output will be in the `dist/` directory.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📝 License

MIT License

## 🙏 Acknowledgments

- [Groq](https://groq.com) for ultra-fast LLM inference
- [YouTube](https://youtube.com) for video platform
- [React](https://react.dev) for UI framework
- [Tailwind CSS](https://tailwindcss.com) for styling

---

Built with ❤️ using React, TypeScript, and Groq AI
