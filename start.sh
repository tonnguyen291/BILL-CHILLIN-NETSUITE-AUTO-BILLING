#!/bin/bash

echo "🏎️  Starting CHAOS DTC BILLING SYSTEM..."

# Check dependencies
if ! command -v python3 &> /dev/null; then
    echo "❌ Python3 is not installed."
    exit 1
fi

if ! command -v npm &> /dev/null; then
    echo "❌ Node.js/npm is not installed."
    exit 1
fi

# Setup Backend
echo "🔧 Setting up Backend..."
cd backend
if [ ! -d "venv" ]; then
    echo "   Creating virtual environment..."
    python3 -m venv venv
    source venv/bin/activate
    pip install -r requirements.txt
else
    source venv/bin/activate
fi

# Check for API Key
if [ -z "$GEMINI_API_KEY" ]; then
    echo "🔑 Enter your Gemini API Key:"
    read -r input_key
    export GEMINI_API_KEY=$input_key
fi

# Start Backend in background
echo "🚀 Starting Backend on port 8000..."
uvicorn main:app --reload --port 8000 > ../backend.log 2>&1 &
BACKEND_PID=$!

# Setup Frontend
cd ../frontend
echo "🔧 Setting up Frontend..."
if [ ! -d "node_modules" ]; then
    echo "   Installing npm packages (this might take a minute)..."
    npm install
fi

# Start Frontend
echo "🚀 Starting Frontend on port 5174..."
npm run dev -- --port 5174 &
FRONTEND_PID=$!

echo "✅ System is running!"
echo "👉 Open http://localhost:5174"
echo "Press CTRL+C to stop."

# Wait for processes
wait $BACKEND_PID $FRONTEND_PID
