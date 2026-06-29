#!/bin/bash
# DocSense Backend — Quick Start

set -e
echo "🚀 Starting DocSense Backend..."

# Check Python
if ! command -v python3 &> /dev/null; then
  echo "❌ Python 3 not found. Install Python 3.10+ first."
  exit 1
fi

# Create venv if not exists
if [ ! -d "venv" ]; then
  echo "📦 Creating virtual environment..."
  python3 -m venv venv
fi

# Activate
source venv/bin/activate

# Install deps
echo "📦 Installing dependencies..."
pip install -r requirements.txt -q

# Check .env
if [ ! -f ".env" ]; then
  echo "⚙️  Creating .env from example..."
  cp .env.example .env
  echo ""
  echo "⚠️  IMPORTANT: Open .env and set your OPENAI_API_KEY before continuing."
  echo "   Then run this script again."
  exit 1
fi

# Create dirs
mkdir -p uploads vector_store

echo ""
echo "✅ Starting FastAPI server on http://localhost:8000"
echo "   API docs: http://localhost:8000/docs"
echo ""
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
