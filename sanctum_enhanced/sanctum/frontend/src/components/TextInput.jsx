import React, { useState, useRef } from 'react'
import { Send, Loader2 } from 'lucide-react'
import useStore from '../store/useStore'
import useStream from '../hooks/useStream'
import VoiceInput from './VoiceInput'

/**
 * TextInput — message input with voice button and send action
 */
const TextInput = () => {
  const [text, setText] = useState('')
  const { isStreaming, isRecording } = useStore()
  const { sendQuery } = useStream()
  const textareaRef = useRef(null)

  const handleSend = () => {
    if (!text.trim() || isStreaming || isRecording) return
    sendQuery(text.trim())
    setText('')
    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }

  const handleKeyDown = (e) => {
    // Enter to send, Shift+Enter for newline
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  // Auto-resize textarea
  const handleTextChange = (e) => {
    setText(e.target.value)
    const ta = textareaRef.current
    if (ta) {
      ta.style.height = 'auto'
      ta.style.height = Math.min(ta.scrollHeight, 120) + 'px'
    }
  }

  const canSend = text.trim() && !isStreaming && !isRecording

  return (
    <div className="flex items-end gap-2 px-3 py-3"
      style={{ borderTop: '1px solid rgba(30,45,69,0.6)' }}>

      {/* Voice Input */}
      <VoiceInput />

      {/* Text area */}
      <div className="flex-1 relative">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={handleTextChange}
          onKeyDown={handleKeyDown}
          disabled={isRecording || isStreaming}
          placeholder={
            isRecording ? '🎤 Recording...'
            : isStreaming ? 'AI is thinking...'
            : 'Ask something about your screen...'
          }
          rows={1}
          className="w-full resize-none rounded-xl px-4 py-2.5 text-xs font-mono text-sanctum-text placeholder:text-sanctum-border outline-none transition-all duration-200 leading-relaxed"
          style={{
            background: 'rgba(22,29,46,0.6)',
            border: '1px solid rgba(30,45,69,0.8)',
            maxHeight: 120,
            scrollbarWidth: 'none',
          }}
        />
      </div>

      {/* Send button */}
      <button
        onClick={handleSend}
        disabled={!canSend}
        title="Send message (Enter)"
        className="flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-200 active:scale-90 disabled:opacity-30"
        style={canSend ? {
          background: 'rgba(99,179,237,0.2)',
          border: '1px solid rgba(99,179,237,0.4)',
        } : {
          background: 'rgba(22,29,46,0.4)',
          border: '1px solid rgba(30,45,69,0.6)',
        }}>
        {isStreaming
          ? <Loader2 size={14} className="text-sanctum-blue animate-spin" />
          : <Send size={14} className={canSend ? 'text-sanctum-blue' : 'text-sanctum-border'} />
        }
      </button>
    </div>
  )
}

export default TextInput
