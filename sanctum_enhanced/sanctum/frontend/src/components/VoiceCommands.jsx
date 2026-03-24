/**
 * VoiceCommands — global voice shortcut layer
 * Hold Space anywhere → speak a command → AI acts on it
 * Examples:
 *   "switch to code monitor"
 *   "analyze my code"
 *   "wipe all data"
 *   "go to mood"
 */
import React, { useEffect, useRef, useState } from 'react'
import { Mic, Zap } from 'lucide-react'
import useStore from '../store/useStore'

const COMMANDS = [
  { pattern: /code|monitor|editor/i,  action: s => s.setActivePanel('code'),  label: 'Switching to Code Monitor' },
  { pattern: /mood|journal|feeling/i, action: s => s.setActivePanel('mood'),  label: 'Switching to Mood Journal' },
  { pattern: /doc|pdf|file/i,         action: s => s.setActivePanel('docs'),  label: 'Switching to Doc Chat' },
  { pattern: /recap|summary/i,        action: s => s.setActivePanel('recap'), label: 'Switching to Smart Recap' },
  { pattern: /chat|home/i,            action: s => s.setActivePanel('chat'),  label: 'Switching to Chat' },
  { pattern: /wipe|delete|clear|panic/i, action: s => { if(window.confirm('Panic wipe all data?')) s.panicWipe() }, label: 'Panic Wipe triggered' },
]

export default function VoiceCommands() {
  const store = useStore()
  const [active, setActive] = useState(false)
  const [result, setResult] = useState('')
  const recRef = useRef(null)

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) return

    const onKeyDown = (e) => {
      if (e.code === 'Space' && e.ctrlKey && !active) {
        e.preventDefault()
        startListening(SpeechRecognition)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [active])

  const startListening = (SpeechRecognition) => {
    setActive(true)
    setResult('')
    const rec = new SpeechRecognition()
    rec.lang = 'en-US'
    rec.interimResults = false
    rec.maxAlternatives = 1
    recRef.current = rec

    rec.onresult = (e) => {
      const text = e.results[0][0].transcript
      setResult(text)
      handleCommand(text)
    }
    rec.onerror = () => setActive(false)
    rec.onend   = () => setTimeout(() => { setActive(false); setResult('') }, 2000)
    rec.start()
  }

  const handleCommand = (text) => {
    for (const cmd of COMMANDS) {
      if (cmd.pattern.test(text)) {
        cmd.action(store)
        setResult(cmd.label)
        return
      }
    }
    setResult(`"${text}" — command not recognised`)
  }

  if (!active) return null

  return (
    <div style={{
      position:'fixed', bottom:60, left:'50%', transform:'translateX(-50%)',
      zIndex:9998, display:'flex', alignItems:'center', gap:10,
      padding:'10px 20px', borderRadius:40,
      background:'rgba(17,22,32,0.97)', border:'1px solid rgba(99,179,237,0.4)',
      boxShadow:'0 0 30px rgba(99,179,237,0.2)',
    }}>
      <Mic size={14} color="#fc8181" style={{ animation:'pulse 0.6s ease-in-out infinite' }} />
      <span style={{ color:'#e2e8f0', fontFamily:'monospace', fontSize:11 }}>
        {result || 'Listening for command...'}
      </span>
      {result && <Zap size={12} color="#68d391" />}
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.3}}`}</style>
    </div>
  )
}
