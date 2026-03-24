import React, { useState } from 'react'
import { Plus, Trash2, MessageSquare, Clock } from 'lucide-react'
import useStore from '../store/useStore'

/**
 * SessionSidebar — local session management (no backend needed)
 * Sessions are stored in memory (Zustand store)
 */
const SessionSidebar = ({ onClose }) => {
  const { currentSessionId, setCurrentSessionId, clearMessages, initSession, sessions, addSession, removeSession } = useStore()

  const handleNewSession = () => {
    const id = initSession()
    addSession({ id, name: `Session ${Date.now().toString(36).slice(-4).toUpperCase()}`, createdAt: new Date() })
    setCurrentSessionId(id)
    clearMessages()
    onClose?.()
  }

  const handleSelectSession = (sessionId) => {
    setCurrentSessionId(sessionId)
    clearMessages()
    onClose?.()
  }

  const handleDelete = (e, sessionId) => {
    e.stopPropagation()
    if (!confirm('Delete this session?')) return
    removeSession(sessionId)
    if (currentSessionId === sessionId) {
      initSession()
      clearMessages()
    }
  }

  const timeAgo = (date) => {
    const diff = Date.now() - new Date(date).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return 'just now'
    if (mins < 60) return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h ago`
    return `${Math.floor(hrs / 24)}d ago`
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3"
        style={{ borderBottom: '1px solid rgba(30,45,69,0.6)' }}>
        <span className="text-xs font-mono text-sanctum-muted tracking-widest">SESSIONS</span>
        <button onClick={handleNewSession}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-mono text-sanctum-blue transition-all"
          style={{ background: 'rgba(99,179,237,0.08)', border: '1px solid rgba(99,179,237,0.2)' }}>
          <Plus size={10} />
          NEW
        </button>
      </div>

      {/* Session list */}
      <div className="flex-1 overflow-y-auto py-2 px-2 space-y-1">
        {sessions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 gap-2">
            <MessageSquare size={20} className="text-sanctum-border" strokeWidth={1} />
            <p className="text-[10px] text-sanctum-border font-mono">No sessions yet</p>
          </div>
        ) : (
          sessions.map(session => (
            <div
              key={session.id}
              onClick={() => handleSelectSession(session.id)}
              className="group flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-all duration-150"
              style={currentSessionId === session.id ? {
                background: 'rgba(99,179,237,0.1)',
                border: '1px solid rgba(99,179,237,0.25)',
              } : {
                background: 'rgba(22,29,46,0.3)',
                border: '1px solid transparent',
              }}>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-mono text-sanctum-text truncate">
                  {session.name}
                </p>
                <div className="flex items-center gap-1 mt-0.5">
                  <Clock size={8} className="text-sanctum-border" />
                  <span className="text-[8px] text-sanctum-border font-mono">
                    {timeAgo(session.createdAt)}
                  </span>
                </div>
              </div>
              <button
                onClick={(e) => handleDelete(e, session.id)}
                className="opacity-0 group-hover:opacity-100 p-1 rounded transition-opacity"
                style={{ color: '#fc8181' }}>
                <Trash2 size={10} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default SessionSidebar
