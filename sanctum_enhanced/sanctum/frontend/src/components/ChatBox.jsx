import React, { useEffect, useRef } from 'react'
import { Monitor, User, Bot } from 'lucide-react'
import useStore from '../store/useStore'

const ChatBox = () => {
  const { messages, isStreaming } = useStore()
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const formatTime = (date) =>
    new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

  if (messages.length === 0) {
    return (
      <div style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:32 }}>
        <Bot size={36} color="#334155" strokeWidth={1} />
        <p style={{ color:'#94a3b8', fontFamily:'monospace', fontSize:13, marginTop:12 }}>SANCTUM is ready — Ask anything</p>
        <p style={{ color:'#334155', fontFamily:'monospace', fontSize:11, marginTop:4 }}>Share your screen · Type a question</p>
      </div>
    )
  }

  return (
    <div style={{ flex:1, overflowY:'auto', padding:'12px 16px', display:'flex', flexDirection:'column', gap:14 }}>
      {messages.map((msg, idx) => {
        const isUser = msg.role === 'user'
        const isLast = idx === messages.length - 1
        const streaming = !isUser && isLast && isStreaming

        return (
          <div key={msg.id} style={{ display:'flex', flexDirection: isUser ? 'row-reverse' : 'row', gap:10, alignItems:'flex-start' }}>

            {/* Avatar */}
            <div style={{
              width:30, height:30, borderRadius:'50%', flexShrink:0, marginTop:2,
              display:'flex', alignItems:'center', justifyContent:'center',
              backgroundColor: isUser ? '#0f2942' : '#0f2a1a',
              border: `1px solid ${isUser ? '#2563eb' : '#16a34a'}`,
            }}>
              {isUser ? <User size={14} color="#60a5fa" /> : <Bot size={14} color="#4ade80" />}
            </div>

            {/* Bubble */}
            <div style={{ maxWidth:'75%', display:'flex', flexDirection:'column', gap:4, alignItems: isUser ? 'flex-end' : 'flex-start' }}>

              {isUser && msg.hasScreenshot && (
                <span style={{ fontSize:10, color:'#60a5fa', fontFamily:'monospace' }}>📸 with screen</span>
              )}

              <div style={{
                padding:'10px 14px',
                borderRadius: isUser ? '14px 3px 14px 14px' : '3px 14px 14px 14px',
                backgroundColor: isUser ? '#1e3a5f' : '#1a2332',
                border: `1px solid ${isUser ? '#2563eb55' : '#334155'}`,
                minWidth:50,
                minHeight:28,
              }}>
                {isUser ? (
                  <p style={{ margin:0, color:'#e2e8f0', fontSize:13, lineHeight:1.6, fontFamily:'monospace', whiteSpace:'pre-wrap', wordBreak:'break-word' }}>
                    {msg.content}
                  </p>
                ) : (
                  <div style={{ color:'#e2e8f0', fontSize:13, lineHeight:1.7 }}>
                    {!msg.content && streaming && (
                      <span style={{ color:'#60a5fa', fontSize:16 }}>▋</span>
                    )}
                    {msg.content && <MdRender text={msg.content} />}
                    {msg.content && streaming && (
                      <span style={{ color:'#60a5fa', marginLeft:2 }}>▋</span>
                    )}
                  </div>
                )}
              </div>

              <span style={{ fontSize:10, color:'#475569', fontFamily:'monospace' }}>
                {formatTime(msg.timestamp)}
              </span>
            </div>
          </div>
        )
      })}
      <div ref={bottomRef} />
    </div>
  )
}

// ── Inline styles constants ──────────────────────────────────────────────────
const C = {
  text:   '#e2e8f0',
  muted:  '#94a3b8',
  blue:   '#60a5fa',
  green:  '#4ade80',
  yellow: '#fbbf24',
  white:  '#f8fafc',
}

// ── Markdown Renderer ────────────────────────────────────────────────────────
const MdRender = ({ text }) => {
  if (!text) return null

  const lines = text.split('\n')
  const out   = []
  let i = 0, ki = 0
  const k = () => `md-${ki++}`

  while (i < lines.length) {
    const line = lines[i]
    const trim = line.trim()

    // ── Fenced code block ──
    if (trim.startsWith('```')) {
      const lang  = trim.slice(3).trim()
      const code  = []
      i++
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        code.push(lines[i])
        i++
      }
      out.push(
        <div key={k()} style={{ margin:'8px 0' }}>
          {lang && (
            <div style={{ background:'#0f172a', borderRadius:'6px 6px 0 0', padding:'3px 10px', fontSize:10, color:C.muted, fontFamily:'monospace', borderBottom:'1px solid #1e293b' }}>
              {lang}
            </div>
          )}
          <pre style={{ margin:0, padding:'10px 12px', background:'#0f172a', borderRadius: lang ? '0 0 6px 6px' : '6px', overflowX:'auto', fontFamily:'monospace', fontSize:11, color:C.green, lineHeight:1.6, border:'1px solid #1e293b', borderTop: lang ? 'none' : '1px solid #1e293b' }}>
            <code>{code.join('\n')}</code>
          </pre>
        </div>
      )
      i++
      continue
    }

    // ── Headings ──
    if (trim.startsWith('#### ')) { out.push(<div key={k()} style={{ fontSize:12, fontWeight:700, color:C.blue, margin:'6px 0 2px' }}>{inline(trim.slice(5))}</div>); i++; continue }
    if (trim.startsWith('### '))  { out.push(<div key={k()} style={{ fontSize:13, fontWeight:700, color:C.blue, margin:'8px 0 3px' }}>{inline(trim.slice(4))}</div>); i++; continue }
    if (trim.startsWith('## '))   { out.push(<div key={k()} style={{ fontSize:15, fontWeight:700, color:C.blue, margin:'10px 0 4px', borderBottom:'1px solid #1e293b', paddingBottom:4 }}>{inline(trim.slice(3))}</div>); i++; continue }
    if (trim.startsWith('# '))    { out.push(<div key={k()} style={{ fontSize:17, fontWeight:800, color:C.blue, margin:'10px 0 5px' }}>{inline(trim.slice(2))}</div>); i++; continue }

    // ── Bullet list ──
    if (/^[\s]*[-*]\s/.test(line)) {
      const items = []
      while (i < lines.length && /^[\s]*[-*]\s/.test(lines[i])) {
        const depth = lines[i].match(/^(\s*)/)[1].length
        items.push(
          <li key={k()} style={{ color:C.text, margin:'3px 0', paddingLeft:4, marginLeft: depth > 0 ? 16 : 0 }}>
            {inline(lines[i].replace(/^[\s]*[-*]\s/, ''))}
          </li>
        )
        i++
      }
      out.push(<ul key={k()} style={{ margin:'4px 0', paddingLeft:20, listStyleType:'disc', color:C.text }}>{items}</ul>)
      continue
    }

    // ── Numbered list ──
    if (/^\d+\.\s/.test(trim)) {
      const items = []
      while (i < lines.length && /^\d+\.\s/.test(lines[i].trim())) {
        items.push(<li key={k()} style={{ color:C.text, margin:'3px 0' }}>{inline(lines[i].replace(/^\d+\.\s/, ''))}</li>)
        i++
      }
      out.push(<ol key={k()} style={{ margin:'4px 0', paddingLeft:20, listStyleType:'decimal', color:C.text }}>{items}</ol>)
      continue
    }

    // ── Blockquote ──
    if (trim.startsWith('> ')) {
      out.push(
        <div key={k()} style={{ borderLeft:'3px solid #3b82f6', paddingLeft:10, margin:'4px 0', color:C.muted, fontStyle:'italic' }}>
          {inline(trim.slice(2))}
        </div>
      )
      i++; continue
    }

    // ── Horizontal rule ──
    if (trim === '---' || trim === '***' || trim === '___') {
      out.push(<hr key={k()} style={{ border:'none', borderTop:'1px solid #1e293b', margin:'10px 0' }} />)
      i++; continue
    }

    // ── Empty line ──
    if (trim === '') {
      out.push(<div key={k()} style={{ height:6 }} />)
      i++; continue
    }

    // ── Normal text ──
    out.push(
      <div key={k()} style={{ color:C.text, margin:'2px 0', lineHeight:1.7, wordBreak:'break-word' }}>
        {inline(line)}
      </div>
    )
    i++
  }

  return <div style={{ color:C.text }}>{out}</div>
}

// ── Inline formatter: **bold**, *italic*, `code`, ~~strike~~ ─────────────────
const inline = (text) => {
  if (!text) return null
  const regex = /(\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`|~~(.+?)~~)/g
  const parts = []
  let last = 0, m, ki = 0
  const k = () => `il-${ki++}`

  while ((m = regex.exec(text)) !== null) {
    if (m.index > last)
      parts.push(<span key={k()} style={{ color:C.text }}>{text.slice(last, m.index)}</span>)

    if (m[0].startsWith('**'))
      parts.push(<strong key={k()} style={{ color:C.white, fontWeight:700 }}>{m[2]}</strong>)
    else if (m[0].startsWith('~~'))
      parts.push(<span key={k()} style={{ color:C.muted, textDecoration:'line-through' }}>{m[5]}</span>)
    else if (m[0].startsWith('*'))
      parts.push(<em key={k()} style={{ color:C.text, fontStyle:'italic' }}>{m[3]}</em>)
    else if (m[0].startsWith('`'))
      parts.push(
        <code key={k()} style={{ background:'#0f172a', border:'1px solid #1e293b', borderRadius:4, padding:'1px 6px', fontSize:11, fontFamily:'monospace', color:C.green }}>
          {m[4]}
        </code>
      )

    last = m.index + m[0].length
  }

  if (last < text.length)
    parts.push(<span key={k()} style={{ color:C.text }}>{text.slice(last)}</span>)

  return parts.length > 0 ? parts : <span style={{ color:C.text }}>{text}</span>
}

export default ChatBox