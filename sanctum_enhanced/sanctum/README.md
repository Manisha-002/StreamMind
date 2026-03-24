# 🛡️ SANCTUM — On-Device AI Assistant

> **Your thoughts. Your device. Your control.**
> All AI runs locally — zero cloud, zero data leaks.

---

## 🚀 Quick Start

### Prerequisites

| Tool | Version | Download |
|------|---------|----------|
| Java | 17+ | https://adoptium.net |
| Maven | 3.8+ | https://maven.apache.org |
| Node.js | 18+ | https://nodejs.org |
| Ollama | Latest | https://ollama.ai |

### Run (Linux/Mac)
```bash
cd sanctum
chmod +x start.sh
./start.sh
```

### Run (Windows)
```
Double-click START.bat
```

### Manual Start (step by step)

**Step 1 — Start Ollama + pull model**
```bash
ollama serve
ollama pull llama3.2:3b
```

**Step 2 — Start Spring Boot backend**
```bash
cd backend
mvn clean package -DskipTests
java -jar target/sanctum-backend-1.0.0.jar
# Runs on http://localhost:8080
```

**Step 3 — Start React frontend**
```bash
cd frontend
npm install
npm run dev
# Opens http://localhost:5173
```

---

## 🏗️ Architecture

```
Browser (React + RunAnywhere SDK)
        │
        ├── Main Chat / Voice / Vision
        │     └── RunAnywhere WebAssembly (LFM2 350M, Whisper, Piper TTS)
        │           ← 100% in-browser, no backend needed
        │
        └── Mood / Docs / Recap
              └── Spring Boot Backend (port 8080)
                    └── Ollama (llama3.2:3b)
                          ← Runs locally on your machine
```

---

## ✨ Features

### 💬 Chat — RunAnywhere SDK (browser-only)
- Local LLM chat — LFM2 350M via WebAssembly
- Screen-aware vision — LFM2-VL 450M
- Voice pipeline — Whisper STT → LFM2 → Piper TTS

### 😊 Mood Journal — Spring Boot + Ollama
- Write or speak your journal entry
- **llama3.2:3b** analyzes real sentiment accurately
- Mood trend graph (last 7 entries)
- AI-generated insight per entry
- Quick emoji picker for instant logging

### 📄 Document Chat — Spring Boot + Apache PDFBox + Ollama
- Upload PDF, TXT, or MD files
- **Apache PDFBox** extracts text — 100% offline, no CDN
- Ask questions — **llama3.2:3b** gives accurate, context-grounded answers
- "This info is not in the document" when answer isn't present (no hallucination)

### ✨ Smart Recap — Spring Boot + Ollama
- AI summary of your conversations + mood patterns
- Personal, specific, encouraging
- Stats: messages sent, average mood score, log count

### 🚨 Panic Wipe
- Hold ⚠️ button 2 seconds — wipes ALL local data instantly
- Shake phone 3 times — triggers wipe on mobile
- Circular progress ring shown while holding
- No server to delete from — privacy by architecture

---

## 📡 API Endpoints (Spring Boot)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Check backend + Ollama status |
| POST | `/api/mood/analyze` | Analyze mood from text |
| POST | `/api/doc/upload` | Upload PDF/TXT (PDFBox extraction) |
| POST | `/api/doc/ask` | Q&A on uploaded document |
| POST | `/api/recap/generate` | Generate smart recap |

---

## 🔒 Privacy Guarantee

- **Zero cloud AI** — all inference on your machine
- **No API keys** — Ollama runs locally
- **No data transmission** — conversations never leave your network
- **Panic Wipe** — instant data destruction, always available
