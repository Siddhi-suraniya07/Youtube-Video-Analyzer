#!/bin/bash

# YouTube Video Analyzer - Startup Script
echo "=================================================="
echo "🎥 YouTube Video Analyzer - Starting Up"
echo "=================================================="
echo ""

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python3 is not installed. Please install Python 3.9+"
    exit 1
fi

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+"
    exit 1
fi

# Function to start backend
start_backend() {
    echo "🐍 Starting Backend Server..."
    cd backend
    
    # Create virtual environment if it doesn't exist
    if [ ! -d "venv" ]; then
        echo "📦 Creating Python virtual environment..."
        python3 -m venv venv
    fi
    
    # Activate virtual environment
    source venv/bin/activate
    
    # Install dependencies
    echo "📦 Installing Python dependencies..."
    pip install -r requirements.txt -q
    
    # Create required directories
    mkdir -p chroma_db instance
    
    # Start the server
    echo "🚀 Starting Flask server on http://localhost:5000"
    python run.py &
    BACKEND_PID=$!
    cd ..
    
    echo "✅ Backend started (PID: $BACKEND_PID)"
}

# Function to start frontend
start_frontend() {
    echo ""
    echo "⚛️  Starting Frontend Server..."
    
    # Install dependencies if needed
    if [ ! -d "node_modules" ]; then
        echo "📦 Installing Node.js dependencies..."
        npm install
    fi
    
    # Start the dev server
    echo "🚀 Starting Vite dev server on http://localhost:5173"
    npm run dev &
    FRONTEND_PID=$!
    
    echo "✅ Frontend started (PID: $FRONTEND_PID)"
}

# Main execution
echo "🔍 Checking prerequisites..."
echo "   Python: $(python3 --version)"
echo "   Node:   $(node --version)"
echo "   npm:    $(npm --version)"
echo ""

# Start services
start_backend
sleep 2
start_frontend

echo ""
echo "=================================================="
echo "🎉 YouTube Video Analyzer is running!"
echo "=================================================="
echo ""
echo "📍 Frontend: http://localhost:5173"
echo "📍 Backend:  http://localhost:5000"
echo "📍 Health:   http://localhost:5000/api/health"
echo ""
echo "Press Ctrl+C to stop all services"
echo "=================================================="

# Wait for user to stop
wait
