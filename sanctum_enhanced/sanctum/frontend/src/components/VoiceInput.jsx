import React from 'react'
import { Mic, MicOff, Square } from 'lucide-react'
import useVoiceInput from '../hooks/useVoiceInput'
import useStore from '../store/useStore'

/**
 * VoiceInput — mic button with hold-to-record and waveform animation
 */
const VoiceInput = () => {
  const { isStreaming } = useStore()
  const { startRecording, stopRecording, isRecording, recordingSeconds } = useVoiceInput()

  const formatTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

  const handleClick = () => {
    if (isRecording) stopRecording()
    else startRecording()
  }

  return (
    <div className="flex flex-col items-center gap-1">
      {/* Waveform animation while recording */}
      {isRecording && (
        <div className="flex items-end gap-0.5 h-5 mb-1">
          {[...Array(7)].map((_, i) => (
            <div
              key={i}
              className="w-0.5 rounded-full bg-sanctum-red"
              style={{
                animation: `waveform ${0.3 + i * 0.08}s ease-in-out infinite alternate`,
                animationDelay: `${i * 0.05}s`,
                height: '100%',
              }}
            />
          ))}
        </div>
      )}

      {/* Timer */}
      {isRecording && (
        <span className="text-[9px] text-sanctum-red font-mono mb-1">
          {formatTime(recordingSeconds)}
        </span>
      )}

      {/* Mic button */}
      <button
        onClick={handleClick}
        disabled={isStreaming && !isRecording}
        title={isRecording ? 'Stop recording' : 'Start voice recording'}
        className="relative flex items-center justify-center w-10 h-10 rounded-full transition-all duration-200 active:scale-90 disabled:opacity-40"
        style={isRecording ? {
          background: 'rgba(252,129,129,0.15)',
          border: '1px solid rgba(252,129,129,0.5)',
          boxShadow: '0 0 20px rgba(252,129,129,0.3)',
        } : {
          background: 'rgba(30,45,69,0.5)',
          border: '1px solid rgba(30,45,69,0.8)',
        }}>
        {/* Pulse ring when recording */}
        {isRecording && (
          <span className="absolute inset-0 rounded-full animate-ping"
            style={{ background: 'rgba(252,129,129,0.2)' }} />
        )}
        {isRecording
          ? <Square size={14} className="text-sanctum-red fill-current" />
          : <Mic size={14} className="text-sanctum-muted" />
        }
      </button>
    </div>
  )
}

export default VoiceInput
