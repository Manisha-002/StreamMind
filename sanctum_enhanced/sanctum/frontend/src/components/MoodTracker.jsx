import React, { useState, useEffect } from 'react'
import { Smile, Mic, Trash2, TrendingUp, Send, AlertCircle } from 'lucide-react'
import useStore from '../store/useStore'
import { analyzeMood } from '../services/api'
import useVoiceInput from '../hooks/useVoiceInput'

const MOOD_EMOJIS = [
  { score: 5, emoji: '😄', label: 'Great',   color: '#68d391' },
  { score: 4, emoji: '🙂', label: 'Good',    color: '#9ae6b4' },
  { score: 3, emoji: '😐', label: 'Neutral', color: '#f6ad55' },
  { score: 2, emoji: '😔', label: 'Low',     color: '#fc8181' },
  { score: 1, emoji: '😰', label: 'Anxious', color: '#e53e3e' },
]

const MoodTracker = () => {
  const { moodEntries, addMoodEntry, deleteMoodEntry } = useStore()
  const [journalText, setJournalText] = useState('')
  const [analyzing, setAnalyzing] = useState(false)
  const [manualScore, setManualScore] = useState(null)
  const [error, setError] = useState('')

  const { startRecording, stopRecording, isRecording, transcribedText } = useVoiceInput(true)

  // When voice transcription arrives, fill the journal text box
  useEffect(() => {
    if (transcribedText) setJournalText(prev => prev ? prev + ' ' + transcribedText : transcribedText)
  }, [transcribedText])

  const handleAnalyze = async () => {
    if (!journalText.trim() && manualScore === null) return
    setAnalyzing(true)
    setError('')

    try {
      let entry

      if (journalText.trim()) {
        // Call Spring Boot backend → Ollama for proper AI analysis
        const analysis = await analyzeMood(journalText.trim())
        entry = {
          text: journalText.trim(),
          score: analysis.score,
          mood: analysis.mood,
          emoji: analysis.emoji,
          insight: analysis.insight,
        }
      } else {
        // Manual emoji pick — no AI needed
        const found = MOOD_EMOJIS.find(m => m.score === manualScore)
        entry = {
          text: '',
          score: manualScore,
          mood: found.label,
          emoji: found.emoji,
          insight: 'Mood logged manually.',
        }
      }

      addMoodEntry(entry)
      setJournalText('')
      setManualScore(null)
    } catch (err) {
      console.error('[MoodTracker]', err)
      setError(err.message.includes('fetch') || err.message.includes('Backend')
        ? 'Backend not running. Start Spring Boot on port 8080.'
        : err.message)
    } finally {
      setAnalyzing(false)
    }
  }

  const recent = moodEntries.slice(0, 7)
  const avgScore = recent.length > 0
    ? (recent.reduce((s, e) => s + e.score, 0) / recent.length).toFixed(1)
    : null

  const formatTime = (d) => new Date(d).toLocaleString([], {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto', padding: 16, gap: 14 }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Smile size={16} color="#68d391" />
          <span style={{ color: '#68d391', fontFamily: 'monospace', fontSize: 11, letterSpacing: '0.2em' }}>MOOD JOURNAL</span>
        </div>
        {avgScore && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 20, background: 'rgba(104,211,145,0.08)', border: '1px solid rgba(104,211,145,0.2)' }}>
            <TrendingUp size={10} color="#68d391" />
            <span style={{ color: '#68d391', fontSize: 10, fontFamily: 'monospace' }}>avg {avgScore}/5</span>
          </div>
        )}
      </div>

      {/* Error banner */}
      {error && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', borderRadius: 8, background: 'rgba(252,129,129,0.1)', border: '1px solid rgba(252,129,129,0.3)' }}>
          <AlertCircle size={12} color="#fc8181" />
          <span style={{ color: '#fc8181', fontFamily: 'monospace', fontSize: 10 }}>{error}</span>
        </div>
      )}

      {/* Quick emoji picker */}
      <div style={{ display: 'flex', gap: 6, justifyContent: 'center', padding: '10px 0', background: 'rgba(22,29,46,0.4)', borderRadius: 10 }}>
        {MOOD_EMOJIS.map(m => (
          <button key={m.score} onClick={() => setManualScore(manualScore === m.score ? null : m.score)}
            title={m.label}
            style={{
              fontSize: 22, background: 'none',
              border: `2px solid ${manualScore === m.score ? m.color : 'transparent'}`,
              borderRadius: 10, padding: '3px 8px', cursor: 'pointer',
              boxShadow: manualScore === m.score ? `0 0 10px ${m.color}55` : 'none',
              transition: 'all 0.15s',
            }}>
            {m.emoji}
          </button>
        ))}
      </div>
      <p style={{ color: '#475569', fontFamily: 'monospace', fontSize: 9, textAlign: 'center', marginTop: -8 }}>
        tap an emoji to quick-log, or write below for AI analysis
      </p>

      {/* Journal textarea + voice */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
        <textarea
          value={journalText}
          onChange={e => setJournalText(e.target.value)}
          placeholder={isRecording
            ? '🎤 Listening... speak freely'
            : 'How are you feeling today? Write or speak — stays on device...'}
          rows={3}
          style={{
            flex: 1, background: 'rgba(22,29,46,0.7)',
            border: `1px solid ${isRecording ? 'rgba(252,129,129,0.4)' : 'rgba(30,45,69,0.8)'}`,
            borderRadius: 10, padding: '10px 12px', color: '#e2e8f0', fontFamily: 'monospace',
            fontSize: 12, resize: 'none', outline: 'none', boxSizing: 'border-box',
            transition: 'border-color 0.2s',
          }}
        />
        <button onClick={isRecording ? stopRecording : startRecording}
          title="Voice journal entry"
          style={{
            width: 42, height: 42, borderRadius: '50%', flexShrink: 0,
            background: isRecording ? 'rgba(252,129,129,0.15)' : 'rgba(30,45,69,0.5)',
            border: `1px solid ${isRecording ? 'rgba(252,129,129,0.5)' : 'rgba(30,45,69,0.8)'}`,
            color: isRecording ? '#fc8181' : '#8892a4', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: isRecording ? '0 0 14px rgba(252,129,129,0.3)' : 'none',
            transition: 'all 0.2s',
          }}>
          <Mic size={14} />
        </button>
      </div>

      {/* Log button */}
      <button
        onClick={handleAnalyze}
        disabled={analyzing || (!journalText.trim() && manualScore === null)}
        style={{
          padding: '10px 0', borderRadius: 8, fontFamily: 'monospace', fontSize: 11,
          background: analyzing ? 'rgba(104,211,145,0.05)' : 'rgba(104,211,145,0.12)',
          border: '1px solid rgba(104,211,145,0.3)', color: '#68d391', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          opacity: (!journalText.trim() && manualScore === null) ? 0.35 : 1,
          transition: 'opacity 0.2s',
        }}>
        <Send size={11} />
        {analyzing ? 'AI analyzing mood...' : 'Log Mood'}
      </button>

      {/* Mood graph */}
      {moodEntries.length > 1 && (
        <div style={{ background: 'rgba(22,29,46,0.5)', borderRadius: 10, padding: 12, border: '1px solid rgba(30,45,69,0.6)' }}>
          <p style={{ color: '#8892a4', fontFamily: 'monospace', fontSize: 9, letterSpacing: '0.2em', marginBottom: 10 }}>
            MOOD TREND (LAST {Math.min(moodEntries.length, 7)})
          </p>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 52 }}>
            {[...moodEntries].slice(0, 7).reverse().map((e) => {
              const def = MOOD_EMOJIS.find(m => m.score === e.score) || MOOD_EMOJIS[2]
              return (
                <div key={e.id} title={`${def.label} (${e.score}/5)`}
                  style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                  <div style={{
                    width: '100%', borderRadius: 4, background: def.color,
                    height: `${(e.score / 5) * 100}%`, minHeight: 6, opacity: 0.85,
                    transition: 'height 0.3s',
                  }} />
                  <span style={{ fontSize: 10 }}>{def.emoji}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Entry list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {moodEntries.length === 0 && (
          <div style={{ textAlign: 'center', padding: 24, color: '#334155', fontFamily: 'monospace', fontSize: 11 }}>
            No entries yet — log how you feel above
          </div>
        )}
        {moodEntries.map(entry => {
          const def = MOOD_EMOJIS.find(m => m.score === entry.score) || MOOD_EMOJIS[2]
          return (
            <div key={entry.id} style={{
              background: 'rgba(22,29,46,0.5)', borderRadius: 10, padding: '10px 12px',
              border: `1px solid ${def.color}33`, display: 'flex', gap: 10, alignItems: 'flex-start',
            }}>
              <span style={{ fontSize: 20, flexShrink: 0 }}>{entry.emoji}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                  <span style={{ color: def.color, fontFamily: 'monospace', fontSize: 10 }}>{entry.mood} ({entry.score}/5)</span>
                  <span style={{ color: '#334155', fontFamily: 'monospace', fontSize: 9 }}>{formatTime(entry.timestamp)}</span>
                </div>
                {entry.text && (
                  <p style={{ color: '#94a3b8', fontSize: 11, margin: '2px 0', lineHeight: 1.5, wordBreak: 'break-word' }}>
                    {entry.text}
                  </p>
                )}
                {entry.insight && (
                  <p style={{ color: '#475569', fontSize: 10, fontStyle: 'italic', margin: '3px 0 0' }}>
                    💡 {entry.insight}
                  </p>
                )}
              </div>
              <button onClick={() => deleteMoodEntry(entry.id)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, flexShrink: 0 }}>
                <Trash2 size={10} color="#475569" />
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default MoodTracker
