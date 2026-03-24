import React, { useEffect, useState } from 'react'
import { PanelLeft, X } from 'lucide-react'
import Header from './components/Header'
import ScreenShare from './components/ScreenShare'
import ChatBox from './components/ChatBox'
import TextInput from './components/TextInput'
import StatusBar from './components/StatusBar'
import SessionSidebar from './components/SessionSidebar'
import ResponseStream from './components/ResponseStream'
import NavTabs from './components/NavTabs'
import MoodTracker from './components/MoodTracker'
import DocChat from './components/DocChat'
import SmartRecap from './components/SmartRecap'
import CodeMonitor from './components/CodeMonitor'
import VoiceCommands from './components/VoiceCommands'
import useRunAnywhereStatus from './hooks/useOllamaStatus'
import useStore from './store/useStore'

const App = () => {
  useRunAnywhereStatus()
  const { initSession, currentSessionId, addSession, activePanel } = useStore()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    if (!currentSessionId) {
      const id = initSession()
      addSession({ id, name:'Session ' + id.split('-').pop().toUpperCase(), createdAt: new Date() })
    }
  }, [])

  const renderPanel = () => {
    switch (activePanel) {
      case 'code':  return <CodeMonitor />
      case 'mood':  return <MoodTracker />
      case 'docs':  return <DocChat />
      case 'recap': return <SmartRecap />
      default:
        return (
          <div className="flex-1 flex flex-col overflow-hidden">
            <ResponseStream />
            <div className="flex-1 overflow-hidden flex flex-col" style={{ background:'rgba(10,10,15,0.4)' }}>
              <ChatBox />
            </div>
            <div style={{ background:'rgba(17,22,32,0.95)' }}>
              <TextInput />
            </div>
          </div>
        )
    }
  }

  const isCode = activePanel === 'code'

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden" style={{ background:'#0a0a0f' }}>
      <div className="scan-overlay" />
      <Header />

      <div className="flex flex-1 overflow-hidden relative">

        {/* Mobile sidebar */}
        {sidebarOpen && (
          <>
            <div className="absolute inset-0 z-30 bg-black/50 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
            <div className="absolute left-0 top-0 bottom-0 z-40 w-56"
              style={{ background:'#111620', borderRight:'1px solid rgba(30,45,69,0.6)' }}>
              <div className="flex items-center justify-end px-3 py-2"
                style={{ borderBottom:'1px solid rgba(30,45,69,0.4)' }}>
                <button onClick={() => setSidebarOpen(false)}><X size={14} className="text-sanctum-muted" /></button>
              </div>
              <SessionSidebar onClose={() => setSidebarOpen(false)} />
            </div>
          </>
        )}

        {/* Desktop left panel — hide for code tab */}
        {!isCode && (
          <div className="hidden md:flex flex-col w-60 flex-shrink-0"
            style={{ borderRight:'1px solid rgba(30,45,69,0.5)' }}>
            <div className="flex-1 overflow-hidden"
              style={{ maxHeight:'45%', borderBottom:'1px solid rgba(30,45,69,0.4)' }}>
              <SessionSidebar />
            </div>
            <div className="flex-1 p-3 overflow-hidden">
              <p className="text-[9px] font-mono text-sanctum-muted tracking-widest mb-2 px-1">SCREEN PREVIEW</p>
              <ScreenShare />
            </div>
          </div>
        )}

        {/* Main panel */}
        <div className="flex-1 flex flex-col overflow-hidden">

          {!isCode && (
            <div className="flex md:hidden items-center justify-between px-3 py-2"
              style={{ borderBottom:'1px solid rgba(30,45,69,0.4)' }}>
              <button onClick={() => setSidebarOpen(true)}
                className="flex items-center gap-1.5 text-[10px] font-mono text-sanctum-muted">
                <PanelLeft size={13} /> Sessions
              </button>
              <div className="scale-75 origin-right"><ScreenShare /></div>
            </div>
          )}

          <NavTabs />

          <div className="flex-1 overflow-hidden flex flex-col">
            {renderPanel()}
          </div>
        </div>
      </div>

      <StatusBar />

      {/* Global voice command overlay — Ctrl+Space anywhere */}
      <VoiceCommands />
    </div>
  )
}

export default App
