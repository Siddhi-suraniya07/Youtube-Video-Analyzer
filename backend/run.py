#!/usr/bin/env python3
"""
YouTube Video Analyzer - Backend Runner
This script provides a convenient way to run the Flask backend server.
"""

import os
import sys
from app import create_app

def main():
    """Main entry point for the application"""
    
    # Check for required environment variables
    from dotenv import load_dotenv
    load_dotenv()
    
    groq_api_key = os.getenv('GROQ_API_KEY', '')
    
    if not groq_api_key or groq_api_key == 'gsk_your_groq_api_key_here':
        print("=" * 60)
        print("⚠️  WARNING: GROQ_API_KEY not configured!")
        print("=" * 60)
        print()
        print("To use this application, you need a Groq API key.")
        print()
        print("Steps to configure:")
        print("1. Go to https://console.groq.com")
        print("2. Create an account and get your API key")
        print("3. Edit backend/.env file")
        print("4. Replace 'gsk_your_groq_api_key_here' with your actual key")
        print()
        print("The server will start but AI features won't work without the API key.")
        print("=" * 60)
        print()
    
    # Ensure required directories exist
    os.makedirs('chroma_db', exist_ok=True)
    os.makedirs('instance', exist_ok=True)
    
    # Create and run the application
    app = create_app()
    
    print("=" * 60)
    print("🚀 YouTube Video Analyzer API")
    print("=" * 60)
    print(f"📍 Server: http://localhost:5000")
    print(f"📍 Health: http://localhost:5000/api/health")
    print(f"📍 Debug: {app.config.get('DEBUG', False)}")
    print("=" * 60)
    print()
    print("Available endpoints:")
    print("  POST /api/analyze          - Analyze YouTube video")
    print("  GET  /api/videos            - List all videos")
    print("  GET  /api/videos/:id        - Get video details")
    print("  POST /api/chat              - Chat about video")
    print("  POST /api/chat/stream       - Stream chat response")
    print("  GET  /api/health            - Health check")
    print()
    print("Press Ctrl+C to stop the server")
    print("=" * 60)
    
    try:
        app.run(
            host='0.0.0.0',
            port=5000,
            debug=True,
            use_reloader=True
        )
    except KeyboardInterrupt:
        print("\n👋 Server stopped. Goodbye!")
        sys.exit(0)

if __name__ == '__main__':
    main()
