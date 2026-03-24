import React, { useState } from 'react'
import { Sparkles, RefreshCw, Clock, MessageSquare, Smile, AlertCircle } from 'lucide-react'
import useStore from '../store/useStore'
import { generateRecap } from '../services/api'

const SmartRecap = () => {
  const { messages, moodEntries, recapText, recapGeneratedAt, setRecap, clearRecap } = useStore()
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')

  const handleGenerate = async () => {
    setGenerating(true)
    setError('')
    clearRecap()

    try {
      // Send messages + mood data to Spring Boot → Ollama for a proper summary
      const result = await generateRecap(messages, moodEntries)
      setRecap(result.recap || 'Could not generate recap.')
    } catch (err) {
      console.error('[SmartRecap]', err)
      if (err.message.includes('fetch') || err.message.includes('Failed to fetch')) {
        setError('Backend not running. Start Spring Boot on port 8080.')
      } else {
        setError('Recap failed: ' + err.message)
      }
    } finally {
      setGenerating(false)
    }
  }

  const formatDate = (d) => new Date(d).toLocaleString([], {
    weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  })

  const totalChats = messages.filter(m => m.role === 'user').length
  const avgMood = moodEntries.length > 0
    ? (moodEntries.slice(0, 7).reduce((s, e) => s + e.score, 0) / Math.min(moodEntries.length, 7)).toFixed(1)
    : null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: 16, gap: 14, overflowY: 'auto' }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Sparkles size={16} color="#f6ad55" />
        <span style={{ color: '#f6ad55', fontFamily: 'monospace', fontSize: 11, letterSpacing: '0.2em' }}>SMART RECAP</span>
      </div>

      {/* Stats */}
      <div style={{ display: 'flex', gap: 8 }}>
        {[
          { icon: MessageSquare, label: 'MESSAGES', value: totalChats, color: '#63b3ed' },
          { icon: Smile,         label: 'AVG MOOD', value: avgMood ? `${avgMood}/5` : '—', color: '#68d391' },
          { icon: Clock,         label: 'LOGS',     value: moodEntries.length, color: '#f6ad55' },
        ].map(({ icon: Icon, label, value, color }) => (
          <div key={label} style={{ flex: 1, padding: '10px 12px', borderRadius: 10, background: 'rgba(22,29,46,0.6)', border: '1px solid rgba(30,45,69,0.6)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <Icon size={11} color={color} />
              <span style={{ color: '#8892a4', fontFamily: 'monospace', fontSize: 9 }}>{label}</span>
            </div>
            <span style={{ color: '#e2e8f0', fontFamily: 'monospace', fontSize: 18, fontWeight: 700 }}>{value}</span>
          </div>
        ))}
      </div>

      {/* Error */}
      {error && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', borderRadius: 8, background: 'rgba(252,129,129,0.1)', border: '1px solid rgba(252,129,129,0.3)' }}>
          <AlertCircle size={12} color="#fc8181" />
          <span style={{ color: '#fc8181', fontFamily: 'monospace', fontSize: 10 }}>{error}</span>
        </div>
      )}

      {/* Generate button */}
      <button onClick={handleGenerate} disabled={generating}
        style={{
          padding: '12px 0', borderRadius: 10, fontFamily: 'monospace', fontSize: 11,
          background: generating ? 'rgba(246,173,85,0.05)' : 'rgba(246,173,85,0.12)',
          border: '1px solid rgba(246,173,85,0.3)', color: '#f6ad55', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          transition: 'all 0.2s',
        }}>
        <RefreshCw size={12} style={{ animation: generating ? 'spin 1s linear infinite' : 'none' }} />
        {generating ? 'Generating recap via Ollama...' : 'Generate Smart Recap'}
      </button>

      {/* Recap output */}
      {recapText && !generating && (
        <div style={{ background: 'rgba(22,29,46,0.7)', borderRadius: 12, padding: 16, border: '1px solid rgba(246,173,85,0.2)', flex: 1 }}>
          {recapGeneratedAt && (
            <p style={{ color: '#475569', fontFamily: 'monospace', fontSize: 9, marginBottom: 12, letterSpacing: '0.1em' }}>
              GENERATED {formatDate(recapGeneratedAt).toUpperCase()}
            </p>
          )}
          <p style={{ color: '#e2e8f0', fontFamily: 'monospace', fontSize: 12, lineHeight: 1.9, margin: 0, whiteSpace: 'pre-wrap' }}>
            {recapText}
          </p>
        </div>
      )}

      {!recapText && !generating && !error && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          <Sparkles size={28} color="#334155" strokeWidth={1} />
          <p style={{ color: '#475569', fontFamily: 'monospace', fontSize: 11, textAlign: 'center', lineHeight: 1.7 }}>
            Generate an AI summary of your conversations<br />and mood patterns using local Ollama
          </p>
          <p style={{ color: '#1e2d45', fontFamily: 'monospace', fontSize: 9, textAlign: 'center' }}>
            Processed by Spring Boot → Ollama · Nothing shared externally
          </p>
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}

export default SmartRecap
