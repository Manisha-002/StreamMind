import React from 'react'
import { Monitor, Mic, Cpu, Download, FileText, Smile, Code2 } from 'lucide-react'
import useStore from '../store/useStore'

const StatusBar = () => {
  const { isScreenSharing, isRecording, isOllamaConnected, isStreaming,
          modelState, modelProgress, activePanel, loadedDoc, moodEntries } = useStore()

  const Pill = ({ icon: Icon, label, active, color='blue', pulse=false }) => {
    const C = {
      blue:   { on:'#63b3ed', bg:'rgba(99,179,237,0.08)',   bd:'rgba(99,179,237,0.25)'   },
      green:  { on:'#68d391', bg:'rgba(104,211,145,0.08)',  bd:'rgba(104,211,145,0.25)'  },
      red:    { on:'#fc8181', bg:'rgba(252,129,129,0.08)',  bd:'rgba(252,129,129,0.25)'  },
      orange: { on:'#f6ad55', bg:'rgba(246,173,85,0.08)',   bd:'rgba(246,173,85,0.25)'   },
      purple: { on:'#a78bfa', bg:'rgba(167,139,250,0.08)',  bd:'rgba(167,139,250,0.25)'  },
      muted:  { on:'#8892a4', bg:'rgba(136,146,164,0.05)',  bd:'rgba(136,146,164,0.15)'  },
    }
    const c = C[active ? color : 'muted']
    return (
      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full"
        style={{ background:c.bg, border:`1px solid ${c.bd}` }}>
        <div className="relative">
          <div className="w-1.5 h-1.5 rounded-full" style={{ background:c.on }} />
          {active && pulse && (
            <div className="absolute inset-0 w-1.5 h-1.5 rounded-full animate-ping"
              style={{ background:c.on, opacity:0.6 }} />
          )}
        </div>
        <Icon size={9} style={{ color:c.on }} />
        <span className="text-[8px] font-mono tracking-wider" style={{ color:c.on }}>{label}</span>
      </div>
    )
  }

  const aiLabel = () => {
    if (modelState === 'downloading') return `DL ${Math.round(modelProgress*100)}%`
    if (modelState === 'loading')     return 'LOADING'
    if (isStreaming)                  return 'THINKING'
    if (isOllamaConnected)            return 'AI READY'
    return 'SDK INIT'
  }
  const aiColor = () => {
    if (modelState==='downloading'||modelState==='loading'||isStreaming) return 'orange'
    return 'green'
  }

  return (
    <div className="flex items-center justify-between px-3 py-1 flex-wrap gap-1"
      style={{ borderTop:'1px solid rgba(30,45,69,0.4)', background:'rgba(10,10,15,0.7)' }}>

      <div className="flex items-center gap-1.5 flex-wrap">
        <Pill icon={Monitor}  label={isScreenSharing?'SCREEN ON':'SCREEN OFF'} active={isScreenSharing} color="blue"   pulse={isScreenSharing} />
        <Pill icon={Mic}      label={isRecording?'RECORDING':'MIC OFF'}         active={isRecording}     color="red"    pulse={isRecording} />
        <Pill icon={modelState==='downloading'?Download:Cpu} label={aiLabel()}  active={isOllamaConnected} color={aiColor()} pulse={isStreaming||modelState==='downloading'||modelState==='loading'} />

        {activePanel==='docs'  && loadedDoc && <Pill icon={FileText} label={loadedDoc.name.slice(0,14)+'…'} active color="purple" />}
        {activePanel==='mood'  && moodEntries.length>0 && <Pill icon={Smile} label={`${moodEntries.length} LOGS`} active color="green" />}
        {activePanel==='code'  && <Pill icon={Code2} label="LIVE AI" active color="purple" pulse />}
      </div>

      <div className="flex items-center gap-2">
        <span className="text-[7px] font-mono text-sanctum-border hidden sm:block">
          Ctrl+Space = voice command
        </span>
        <span className="text-[7px] font-mono px-1.5 py-0.5 rounded"
          style={{ background:'rgba(30,45,69,0.4)', color:'#334155' }}>
          RunAnywhere · Ollama · 100% Local
        </span>
      </div>
    </div>
  )
}

export default StatusBar
