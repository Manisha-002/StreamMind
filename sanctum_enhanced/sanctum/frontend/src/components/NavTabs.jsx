import React from 'react'
import { MessageSquare, Smile, FileText, Sparkles, Code2 } from 'lucide-react'
import useStore from '../store/useStore'

const TABS = [
  { id: 'chat',  label: 'Chat',    Icon: MessageSquare, color: '#63b3ed' },
  { id: 'code',  label: 'Code AI', Icon: Code2,         color: '#a78bfa' },
  { id: 'mood',  label: 'Mood',    Icon: Smile,         color: '#68d391' },
  { id: 'docs',  label: 'Docs',    Icon: FileText,      color: '#f6ad55' },
  { id: 'recap', label: 'Recap',   Icon: Sparkles,      color: '#fc8181' },
]

const NavTabs = () => {
  const { activePanel, setActivePanel } = useStore()

  return (
    <div style={{ display: 'flex', borderBottom: '1px solid rgba(30,45,69,0.6)', background: 'rgba(17,22,32,0.95)', flexShrink: 0 }}>
      {TABS.map(({ id, label, Icon, color }) => {
        const active = activePanel === id
        return (
          <button key={id} onClick={() => setActivePanel(id)}
            style={{
              flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
              justifyContent: 'center', gap: 3, padding: '8px 4px', cursor: 'pointer',
              background: active ? `${color}10` : 'none', border: 'none',
              borderBottom: active ? `2px solid ${color}` : '2px solid transparent',
              transition: 'all 0.15s',
            }}>
            <Icon size={13} color={active ? color : '#475569'} />
            <span style={{ fontFamily: 'monospace', fontSize: 8, letterSpacing: '0.12em', color: active ? color : '#475569' }}>
              {label.toUpperCase()}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export default NavTabs
