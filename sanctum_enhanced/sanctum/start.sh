#!/bin/bash
set -e

echo ""
echo "╔══════════════════════════════════════════╗"
echo "║         SANCTUM — Starting Up            ║"
echo "╚══════════════════════════════════════════╝"
echo ""

# ── Check prerequisites ─────────────────────────────────────────────────────
command -v java   >/dev/null 2>&1 || { echo "❌ Java 17+ not found. Install from https://adoptium.net"; exit 1; }
command -v mvn    >/dev/null 2>&1 || { echo "❌ Maven not found. Install from https://maven.apache.org"; exit 1; }
command -v ollama >/dev/null 2>&1 || { echo "❌ Ollama not found. Install from https://ollama.ai"; exit 1; }
command -v node   >/dev/null 2>&1 || { echo "❌ Node.js not found. Install from https://nodejs.org"; exit 1; }

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$SCRIPT_DIR/backend"
FRONTEND_DIR="$SCRIPT_DIR/frontend"
LOG_DIR="$SCRIPT_DIR/logs"
mkdir -p "$LOG_DIR"

# ── 1. Start Ollama ─────────────────────────────────────────────────────────
echo "🤖 Starting Ollama..."
if ! pgrep -x "ollama" >/dev/null; then
  ollama serve > "$LOG_DIR/ollama.log" 2>&1 &
  OLLAMA_PID=$!
  echo "   Ollama started (PID $OLLAMA_PID)"
  sleep 3
else
  echo "   Ollama already running"
fi

# Pull model if not present
echo "📦 Checking AI model (llama3.2:3b)..."
if ! ollama list | grep -q "llama3.2:3b"; then
  echo "   Pulling llama3.2:3b — first time only (~2GB)..."
  ollama pull llama3.2:3b
fi
echo "   ✅ Model ready"

# ── 2. Build + Start Spring Boot backend ───────────────────────────────────
echo ""
echo "⚙️  Building Spring Boot backend..."
cd "$BACKEND_DIR"
mvn clean package -q -DskipTests
echo "   ✅ Build complete"

echo "🚀 Starting Spring Boot backend on port 8080..."
java -jar target/sanctum-backend-1.0.0.jar > "$LOG_DIR/backend.log" 2>&1 &
BACKEND_PID=$!
echo "   Backend started (PID $BACKEND_PID)"

# Wait for backend to be ready
echo "   Waiting for backend..."
for i in $(seq 1 15); do
  if curl -sf http://localhost:8080/api/health >/dev/null 2>&1; then
    echo "   ✅ Backend ready"
    break
  fi
  sleep 2
done

# ── 3. Start Frontend ───────────────────────────────────────────────────────
echo ""
echo "🌐 Starting React frontend on port 5173..."
cd "$FRONTEND_DIR"
if [ ! -d "node_modules" ]; then
  echo "   Installing npm packages..."
  npm install
fi
npm run dev > "$LOG_DIR/frontend.log" 2>&1 &
FRONTEND_PID=$!
echo "   Frontend started (PID $FRONTEND_PID)"
sleep 2

# ── Ready ────────────────────────────────────────────────────────────────────
echo ""
echo "╔══════════════════════════════════════════╗"
echo "║  ✅ SANCTUM is running!                  ║"
echo "║                                          ║"
echo "║  Open: http://localhost:5173             ║"
echo "║  API:  http://localhost:8080/api/health  ║"
echo "║                                          ║"
echo "║  Press Ctrl+C to stop all services       ║"
echo "╚══════════════════════════════════════════╝"
echo ""

# Save PIDs for STOP script
echo "$BACKEND_PID" > "$LOG_DIR/backend.pid"
echo "$FRONTEND_PID" > "$LOG_DIR/frontend.pid"

# Wait — Ctrl+C will kill this script and child processes
trap "echo ''; echo 'Stopping SANCTUM...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo 'Stopped.'" EXIT
wait
