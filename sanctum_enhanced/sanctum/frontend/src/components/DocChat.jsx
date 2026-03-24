import React, { useState, useRef, useEffect } from 'react'
import { FileText, Upload, X, Send, Bot, User, Loader2, AlertCircle } from 'lucide-react'
import useStore from '../store/useStore'
import { uploadDocument, askDocument } from '../services/api'

const DocChat = () => {
  const {
    loadedDoc, setLoadedDoc, clearLoadedDoc,
    docMessages, addDocMessage, updateLastDocAssistantMessage, clearDocMessages,
    isStreaming, setIsStreaming,
  } = useStore()

  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef(null)
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [docMessages])

  const handleFile = async (file) => {
    if (!file) return
    setLoading(true)
    setError('')
    clearDocMessages()

    try {
      // Spring Boot backend handles PDF extraction with Apache PDFBox — 100% offline
      const result = await uploadDocument(file)

      if (!result.text || result.text.trim().length === 0) {
        setError('No readable text found in this file.')
        return
      }

      setLoadedDoc({
        name: result.filename || file.name,
        text: result.text,
        size: file.size,
        chars: result.chars || result.text.length,
      })
    } catch (err) {
      console.error('[DocChat upload]', err)
      if (err.message.includes('fetch') || err.message.includes('Failed to fetch')) {
        setError('Backend not running. Start Spring Boot on port 8080 first.')
      } else {
        setError('Upload failed: ' + err.message)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  const handleAsk = async () => {
    if (!question.trim() || !loadedDoc || isStreaming) return
    const q = question.trim()
    setQuestion('')
    setError('')

    addDocMessage('user', q)
    addDocMessage('assistant', '⏳ Thinking...')
    setIsStreaming(true)

    try {
      // Spring Boot calls Ollama with doc context — accurate, context-aware answers
      const result = await askDocument(loadedDoc.text, q, loadedDoc.name)
      updateLastDocAssistantMessage(result.answer || 'No answer returned.')
    } catch (err) {
      console.error('[DocChat ask]', err)
      const msg = err.message.includes('fetch')
        ? '❌ Backend not reachable. Make sure Spring Boot is running on port 8080.'
        : `❌ Error: ${err.message}`
      updateLastDocAssistantMessage(msg)
    } finally {
      setIsStreaming(false)
    }
  }

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  // ── Upload screen ────────────────────────────────────────────────────────────
  if (!loadedDoc) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: 16, gap: 12 }}>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <FileText size={16} color="#a78bfa" />
          <span style={{ color: '#a78bfa', fontFamily: 'monospace', fontSize: 11, letterSpacing: '0.2em' }}>DOCUMENT CHAT</span>
        </div>

        {error && (
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '10px 12px', borderRadius: 8, background: 'rgba(252,129,129,0.1)', border: '1px solid rgba(252,129,129,0.3)' }}>
            <AlertCircle size={13} color="#fc8181" style={{ flexShrink: 0, marginTop: 1 }} />
            <span style={{ color: '#fc8181', fontFamily: 'monospace', fontSize: 10, lineHeight: 1.5 }}>{error}</span>
          </div>
        )}

        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => !loading && fileRef.current?.click()}
          style={{
            flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            gap: 14, borderRadius: 12, cursor: loading ? 'wait' : 'pointer',
            border: `2px dashed ${dragOver ? '#a78bfa' : 'rgba(30,45,69,0.8)'}`,
            background: dragOver ? 'rgba(167,139,250,0.05)' : 'rgba(22,29,46,0.3)',
            transition: 'all 0.2s',
          }}>

          {loading
            ? <Loader2 size={32} color="#a78bfa" style={{ animation: 'spin 1s linear infinite' }} />
            : <Upload size={32} color={dragOver ? '#a78bfa' : '#334155'} />
          }

          <div style={{ textAlign: 'center' }}>
            <p style={{ color: dragOver ? '#a78bfa' : '#8892a4', fontFamily: 'monospace', fontSize: 12 }}>
              {loading ? 'Extracting text...' : 'Drop a file or click to browse'}
            </p>
            <p style={{ color: '#334155', fontFamily: 'monospace', fontSize: 10, marginTop: 6 }}>
              PDF · TXT · MD
            </p>
            <p style={{ color: '#1e2d45', fontFamily: 'monospace', fontSize: 9, marginTop: 4 }}>
              Processed by Apache PDFBox on your local server — no cloud
            </p>
          </div>
        </div>

        <input ref={fileRef} type="file" accept=".pdf,.txt,.md,text/plain,application/pdf"
          style={{ display: 'none' }}
          onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />

        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    )
  }

  // ── Chat screen ──────────────────────────────────────────────────────────────
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>

      {/* Doc header */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px',
        borderBottom: '1px solid rgba(30,45,69,0.6)', background: 'rgba(22,29,46,0.5)', flexShrink: 0,
      }}>
        <FileText size={13} color="#a78bfa" />
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ color: '#e2e8f0', fontFamily: 'monospace', fontSize: 11, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {loadedDoc.name}
          </p>
          <p style={{ color: '#475569', fontFamily: 'monospace', fontSize: 9, margin: 0 }}>
            {formatSize(loadedDoc.size)} · {loadedDoc.chars?.toLocaleString()} chars · local PDFBox
          </p>
        </div>
        <button onClick={() => { clearLoadedDoc(); clearDocMessages(); setError('') }}
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
          <X size={12} color="#8892a4" />
        </button>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {docMessages.length === 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 10 }}>
            <Bot size={28} color="#334155" strokeWidth={1} />
            <p style={{ color: '#94a3b8', fontFamily: 'monospace', fontSize: 11, textAlign: 'center' }}>
              Ask anything about <strong style={{ color: '#a78bfa' }}>{loadedDoc.name}</strong>
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, width: '100%' }}>
              {['What is the main topic?', 'Summarize in 3 points', 'What are the key conclusions?'].map(q => (
                <button key={q} onClick={() => { setQuestion(q) }}
                  style={{
                    padding: '7px 12px', borderRadius: 8, background: 'rgba(167,139,250,0.07)',
                    border: '1px solid rgba(167,139,250,0.2)', color: '#a78bfa',
                    fontFamily: 'monospace', fontSize: 10, cursor: 'pointer', textAlign: 'left',
                  }}>
                  → {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {docMessages.map((msg, idx) => {
          const isUser = msg.role === 'user'
          return (
            <div key={msg.id} style={{ display: 'flex', gap: 8, flexDirection: isUser ? 'row-reverse' : 'row', alignItems: 'flex-start' }}>
              <div style={{
                width: 26, height: 26, borderRadius: '50%', flexShrink: 0, marginTop: 2,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: isUser ? '#0f2942' : '#1a1040',
                border: `1px solid ${isUser ? '#2563eb' : '#7c3aed'}`,
              }}>
                {isUser ? <User size={12} color="#60a5fa" /> : <Bot size={12} color="#a78bfa" />}
              </div>
              <div style={{
                maxWidth: '82%', padding: '8px 12px',
                borderRadius: isUser ? '12px 3px 12px 12px' : '3px 12px 12px 12px',
                background: isUser ? '#1e3a5f' : '#1a1535',
                border: `1px solid ${isUser ? '#2563eb44' : '#7c3aed44'}`,
              }}>
                <p style={{ margin: 0, color: '#e2e8f0', fontSize: 12, fontFamily: 'monospace', lineHeight: 1.6, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                  {msg.content}
                </p>
              </div>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{ display: 'flex', gap: 8, padding: '10px 14px', borderTop: '1px solid rgba(30,45,69,0.6)', flexShrink: 0 }}>
        <input
          value={question}
          onChange={e => setQuestion(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleAsk()}
          disabled={isStreaming}
          placeholder="Ask about this document..."
          style={{
            flex: 1, background: 'rgba(22,29,46,0.6)', border: '1px solid rgba(30,45,69,0.8)',
            borderRadius: 8, padding: '8px 12px', color: '#e2e8f0', fontFamily: 'monospace',
            fontSize: 11, outline: 'none',
          }}
        />
        <button onClick={handleAsk} disabled={isStreaming || !question.trim()}
          style={{
            width: 36, height: 36, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: question.trim() && !isStreaming ? 'rgba(167,139,250,0.2)' : 'rgba(22,29,46,0.4)',
            border: `1px solid ${question.trim() && !isStreaming ? 'rgba(167,139,250,0.4)' : 'rgba(30,45,69,0.6)'}`,
            cursor: 'pointer', transition: 'all 0.15s',
          }}>
          {isStreaming
            ? <Loader2 size={13} color="#a78bfa" style={{ animation: 'spin 1s linear infinite' }} />
            : <Send size={13} color={question.trim() ? '#a78bfa' : '#1e2d45'} />
          }
        </button>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}

export default DocChat
