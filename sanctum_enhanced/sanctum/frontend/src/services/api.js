/**
 * api.js — SANCTUM Backend API Service
 * All AI features (mood, doc chat, recap) go through Spring Boot backend on port 8080.
 * RunAnywhere SDK still handles: main chat LLM, voice STT/TTS, screen vision.
 */

const BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8080'

const headers = { 'Content-Type': 'application/json' }

// ── Health ────────────────────────────────────────────────────────────────────

export const checkBackendHealth = async () => {
  const res = await fetch(`${BASE_URL}/api/health`)
  if (!res.ok) throw new Error('Backend not reachable')
  return res.json()
}

// ── Mood Analysis ─────────────────────────────────────────────────────────────

/**
 * Analyze mood from journal text.
 * Returns: { score: 1-5, mood: "Good", emoji: "🙂", insight: "..." }
 */
export const analyzeMood = async (text) => {
  const res = await fetch(`${BASE_URL}/api/mood/analyze`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ text }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || `Mood analysis failed: ${res.status}`)
  }
  return res.json()
}

// ── Document Chat ─────────────────────────────────────────────────────────────

/**
 * Upload a PDF/TXT/MD file — server extracts text with PDFBox (offline).
 * Returns: { text: "...", chars: 1234, filename: "doc.pdf" }
 */
export const uploadDocument = async (file) => {
  const formData = new FormData()
  formData.append('file', file)

  const res = await fetch(`${BASE_URL}/api/doc/upload`, {
    method: 'POST',
    body: formData,
    // No Content-Type header — browser sets it with boundary for multipart
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || `Upload failed: ${res.status}`)
  }
  return res.json()
}

/**
 * Ask a question about an already-uploaded document.
 * Returns: { answer: "..." }
 */
export const askDocument = async (docText, question, filename) => {
  const res = await fetch(`${BASE_URL}/api/doc/ask`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ docText, question, filename }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || `Q&A failed: ${res.status}`)
  }
  return res.json()
}

// ── Smart Recap ───────────────────────────────────────────────────────────────

/**
 * Generate a smart recap from messages + mood entries.
 * Returns: { recap: "..." }
 */
export const generateRecap = async (messages, moodEntries) => {
  const res = await fetch(`${BASE_URL}/api/recap/generate`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ messages, moodEntries }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || `Recap failed: ${res.status}`)
  }
  return res.json()
}

// ── Legacy stubs (used by existing hooks) ────────────────────────────────────
export const checkStatus = () => Promise.resolve({ data: { status: 'runanywhere', models: [] } })
export const checkHealth = () => Promise.resolve({ data: { ok: true } })
export const sendTextMessage = () => Promise.reject(new Error('Use useStream hook instead'))
export const sendScreenQuery = () => Promise.reject(new Error('Use useStream hook instead'))
export const sendVoiceQuery = () => Promise.reject(new Error('Use useVoiceInput hook instead'))
export const getHistory = () => Promise.resolve({ data: [] })
export const getSessions = () => Promise.resolve({ data: [] })
export const deleteHistory = () => Promise.resolve({ data: {} })
export const createSession = () => Promise.resolve({ data: {} })

export default { checkStatus, checkHealth, checkBackendHealth, analyzeMood, uploadDocument, askDocument, generateRecap }
