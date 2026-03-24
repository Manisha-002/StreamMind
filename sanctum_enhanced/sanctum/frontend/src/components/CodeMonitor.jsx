import React, { useState, useEffect, useRef, useCallback } from 'react'
import {
  Code2, Wifi, WifiOff, AlertCircle, AlertTriangle,
  Info, CheckCircle2, Zap, Copy, ChevronDown, ChevronUp,
  RefreshCw, Terminal, Lightbulb
} from 'lucide-react'

// ─── WebSocket URL — uses Vite proxy (/ws → :8080) ───────────────────────────
// Single shared connection — prevents duplicate connect on React StrictMode
const getWsUrl = () => {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${proto}//${window.location.host}/ws/code-monitor`
}

const LANG_COLOR = {
  javascript:'#f7df1e', typescript:'#3178c6', python:'#3572A5',
  java:'#b07219', cpp:'#f34b7d', rust:'#dea584',
  go:'#00add8', html:'#e34c26', css:'#563d7c', default:'#63b3ed',
}
const SEV = {
  error:   { color:'#fc8181', bg:'rgba(252,129,129,0.10)', border:'rgba(252,129,129,0.28)', Icon:AlertCircle   },
  warning: { color:'#f6ad55', bg:'rgba(246,173,85,0.10)',  border:'rgba(246,173,85,0.28)',  Icon:AlertTriangle },
  info:    { color:'#63b3ed', bg:'rgba(99,179,237,0.08)',  border:'rgba(99,179,237,0.22)',  Icon:Info          },
}
const LANGS = ['javascript','typescript','python','java','go','rust','cpp','html','css']

const SAMPLES = {
  javascript:`function fetchUser(id) {\n  var url = "http://api.example.com/user/" + id\n  fetch(url)\n    .then(res => res.json())\n    .then(data => {\n      console.log(data)\n      var name = data.name\n      document.getElementById("user").innerHTML = name\n    })\n  // TODO: add error handling\n  // TODO: sanitize innerHTML\n}`,
  python:`import os\n\ndef read_config(path):\n    f = open(path)\n    data = f.read()\n    password = "admin123"  # hardcoded secret!\n    exec(data)  # dangerous!\n    return data\n\ndef divide(a, b):\n    return a / b  # no zero check`,
  java:`public class UserService {\n    private String dbPassword = "secret123";\n\n    public void processUser(String input) {\n        String query = "SELECT * FROM users WHERE name = '" + input + "'";\n        // SQL injection risk!\n        System.out.println(query);\n    }\n\n    public void unusedMethod() {\n        // This is never called\n    }\n}`,
  typescript:`interface User {\n  id: number\n  name: string\n}\n\nasync function getUser(id: any): Promise<User> {\n  // 'any' type defeats TypeScript\n  const res = await fetch('/api/user/' + id)\n  const data = await res.json()\n  console.log('fetched:', data)  // debug log left in\n  return data as User  // unsafe cast\n}`,
}

// ─── Singleton WS manager — prevents double-connect in React StrictMode ───────
let _ws = null
let _listeners = []
const notify = (msg) => _listeners.forEach(fn => fn(msg))

function getOrCreateWs(onStatusChange) {
  if (_ws && (_ws.readyState === WebSocket.OPEN || _ws.readyState === WebSocket.CONNECTING)) {
    return _ws
  }
  _ws = new WebSocket(getWsUrl())

  _ws.onopen = () => {
    _ws.send(JSON.stringify({ type:'identify', client:'browser' }))
    onStatusChange('open')
  }
  _ws.onmessage = (e) => {
    try { notify(JSON.parse(e.data)) } catch {}
  }
  _ws.onclose = () => {
    _ws = null
    onStatusChange('close')
  }
  _ws.onerror = () => {
    onStatusChange('error')
  }
  return _ws
}

function sendWs(data) {
  if (_ws && _ws.readyState === WebSocket.OPEN) {
    _ws.send(JSON.stringify(data))
    return true
  }
  return false
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function CodeMonitor() {
  const [status,      setStatus]      = useState('disconnected') // 'connecting'|'connected'|'disconnected'|'error'
  const [analysis,    setAnalysis]    = useState(null)
  const [analyzing,   setAnalyzing]   = useState(false)
  const [language,    setLanguage]    = useState('javascript')
  const [code,        setCode]        = useState(SAMPLES.javascript)
  const [expandedIdx, setExpandedIdx] = useState(null)
  const [filterSev,   setFilterSev]   = useState('all')
  const [clients,     setClients]     = useState(0)
  const [history,     setHistory]     = useState([])
  const [copied,      setCopied]      = useState(false)

  const debounceRef = useRef(null)
  const taRef       = useRef(null)
  const lnRef       = useRef(null)
  const mountedRef  = useRef(true)

  // ── Connect ─────────────────────────────────────────────────────────────────
  const connect = useCallback(() => {
    setStatus('connecting')
    getOrCreateWs((evt) => {
      if (!mountedRef.current) return
      if (evt === 'open') {
        setStatus('connected')
        // Auto-analyze sample on first connect
        setTimeout(() => {
          if (sendWs({ type:'code_update', code, language, filename:`file.${language==='javascript'?'js':language==='typescript'?'ts':language==='python'?'py':'txt'}`, cursorLine:0 })) {
            setAnalyzing(true)
          }
        }, 400)
      } else if (evt === 'close') {
        setStatus('disconnected')
      } else if (evt === 'error') {
        setStatus('error')
      }
    })
  }, [])

  // ── Subscribe to messages ───────────────────────────────────────────────────
  useEffect(() => {
    mountedRef.current = true
    const handler = (msg) => {
      if (!mountedRef.current) return
      if (msg.type === 'analysis_result') {
        setAnalysis(msg.data)
        setAnalyzing(false)
        setHistory(h => [{ ...msg.data, ts: Date.now() }, ...h].slice(0, 5))
      }
      if (msg.type === 'analyzing')  setAnalyzing(true)
      if (msg.type === 'connected')  setClients(msg.data?.totalClients || 1)
    }
    _listeners.push(handler)

    // Connect if not already
    if (!_ws || _ws.readyState === WebSocket.CLOSED || _ws.readyState === WebSocket.CLOSING) {
      connect()
    } else {
      setStatus(_ws.readyState === WebSocket.OPEN ? 'connected' : 'connecting')
    }

    return () => {
      mountedRef.current = false
      _listeners = _listeners.filter(fn => fn !== handler)
    }
  }, [connect])

  // ── Send code ───────────────────────────────────────────────────────────────
  const sendCode = useCallback((c, lang) => {
    const ext = lang==='javascript'?'js':lang==='typescript'?'ts':lang==='python'?'py':lang
    if (sendWs({ type:'code_update', code:c, language:lang, filename:`file.${ext}`, cursorLine:0 })) {
      setAnalyzing(true)
    }
  }, [])

  const onCodeChange = (e) => {
    const val = e.target.value
    setCode(val)
    syncScroll()
    clearTimeout(debounceRef.current)
    if (status !== 'connected') return
    debounceRef.current = setTimeout(() => sendCode(val, language), 800)
  }

  const onLangChange = (lang) => {
    setLanguage(lang)
    const s = SAMPLES[lang] || ''
    setCode(s)
    setAnalysis(null)
    setTimeout(() => sendCode(s, lang), 300)
  }

  const syncScroll = () => {
    if (taRef.current && lnRef.current)
      lnRef.current.scrollTop = taRef.current.scrollTop
  }

  const forceAnalyze = () => {
    if (status !== 'connected') { connect(); return }
    sendCode(code, language)
  }

  const copyCode = () => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }

  // ── Derived ──────────────────────────────────────────────────────────────────
  const issues   = analysis?.issues || []
  const filtered = filterSev === 'all' ? issues : issues.filter(i => i.severity === filterSev)
  const errCnt   = issues.filter(i => i.severity==='error').length
  const warnCnt  = issues.filter(i => i.severity==='warning').length
  const infoCnt  = issues.filter(i => i.severity==='info').length
  const score    = analysis?.score ?? null
  const lines    = code.split('\n')
  const scoreColor = score===null?'#8892a4':score>=80?'#68d391':score>=55?'#f6ad55':'#fc8181'
  const lcolor   = LANG_COLOR[language] || LANG_COLOR.default

  const byLine = {}
  issues.forEach(iss => {
    if (!byLine[iss.line]) byLine[iss.line] = []
    byLine[iss.line].push(iss)
  })

  const isConnected = status === 'connected'

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100%', background:'#0a0a0f', overflow:'hidden' }}>

      {/* ── Top bar ── */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'8px 14px', borderBottom:'1px solid rgba(30,45,69,0.6)', flexShrink:0, background:'rgba(17,22,32,0.95)' }}>
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <Code2 size={14} color="#63b3ed" />
          <span style={{ color:'#63b3ed', fontFamily:'monospace', fontSize:10, letterSpacing:'0.2em' }}>CODE MONITOR</span>
          {clients > 0 && isConnected && (
            <span style={{ color:'#68d391', fontFamily:'monospace', fontSize:8, padding:'2px 8px', borderRadius:10, background:'rgba(104,211,145,0.08)', border:'1px solid rgba(104,211,145,0.2)' }}>
              {clients} connected
            </span>
          )}
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          {score !== null && (
            <div style={{ padding:'3px 10px', borderRadius:20, background:`${scoreColor}15`, border:`1px solid ${scoreColor}40` }}>
              <span style={{ color:scoreColor, fontFamily:'monospace', fontSize:10, fontWeight:700 }}>{score}/100</span>
            </div>
          )}
          <button
            onClick={isConnected ? () => { if(_ws) _ws.close(); setStatus('disconnected') } : connect}
            style={{ display:'flex', alignItems:'center', gap:5, padding:'4px 10px', borderRadius:8, cursor:'pointer', fontFamily:'monospace', fontSize:10, background:isConnected?'rgba(104,211,145,0.1)':status==='connecting'?'rgba(246,173,85,0.1)':'rgba(99,179,237,0.1)', border:`1px solid ${isConnected?'rgba(104,211,145,0.3)':status==='connecting'?'rgba(246,173,85,0.3)':'rgba(99,179,237,0.3)'}`, color:isConnected?'#68d391':status==='connecting'?'#f6ad55':'#63b3ed' }}>
            {status==='connecting'
              ? <RefreshCw size={10} style={{ animation:'spin 1s linear infinite' }} />
              : isConnected ? <Wifi size={10} /> : <WifiOff size={10} />}
            {status==='connecting' ? 'Connecting...' : isConnected ? 'Live' : 'Connect'}
          </button>
        </div>
      </div>

      {/* ── Main split ── */}
      <div style={{ display:'flex', flex:1, overflow:'hidden' }}>

        {/* ── LEFT: Editor ── */}
        <div style={{ flex:1, display:'flex', flexDirection:'column', borderRight:'1px solid rgba(30,45,69,0.5)', minWidth:0 }}>

          {/* Toolbar */}
          <div style={{ display:'flex', alignItems:'center', gap:8, padding:'5px 10px', borderBottom:'1px solid rgba(30,45,69,0.4)', background:'rgba(17,22,32,0.8)', flexShrink:0 }}>
            <select value={language} onChange={e => onLangChange(e.target.value)}
              style={{ background:'rgba(22,29,46,0.9)', border:'1px solid rgba(30,45,69,0.8)', borderRadius:5, color:lcolor, fontFamily:'monospace', fontSize:10, padding:'3px 7px', cursor:'pointer', outline:'none' }}>
              {LANGS.map(l => <option key={l} value={l} style={{ color:'#e2e8f0', background:'#111620' }}>{l}</option>)}
            </select>

            <div style={{ flex:1, display:'flex', alignItems:'center', gap:6 }}>
              {analyzing ? (
                <><Zap size={9} color="#f6ad55" style={{ animation:'pulse 0.8s ease-in-out infinite' }} />
                <span style={{ color:'#f6ad55', fontFamily:'monospace', fontSize:9 }}>Ollama AI analyzing...</span></>
              ) : isConnected ? (
                <><div style={{ width:5, height:5, borderRadius:'50%', background:'#68d391', animation:'pulse 2.5s ease-in-out infinite' }} />
                <span style={{ color:'#68d391', fontFamily:'monospace', fontSize:9 }}>Live — edit to analyze</span></>
              ) : status === 'error' ? (
                <span style={{ color:'#fc8181', fontFamily:'monospace', fontSize:9 }}>Start Spring Boot on port 8080, then click Connect</span>
              ) : (
                <span style={{ color:'#334155', fontFamily:'monospace', fontSize:9 }}>Not connected</span>
              )}
            </div>

            <button onClick={forceAnalyze}
              style={{ display:'flex', alignItems:'center', gap:4, padding:'3px 8px', borderRadius:5, background:'rgba(99,179,237,0.1)', border:'1px solid rgba(99,179,237,0.2)', color:'#63b3ed', fontFamily:'monospace', fontSize:9, cursor:'pointer' }}>
              <Zap size={9} /> Analyze
            </button>
            <button onClick={copyCode}
              style={{ display:'flex', alignItems:'center', gap:4, padding:'3px 8px', borderRadius:5, background:'rgba(22,29,46,0.5)', border:'1px solid rgba(30,45,69,0.5)', color: copied?'#68d391':'#8892a4', fontFamily:'monospace', fontSize:9, cursor:'pointer' }}>
              <Copy size={9} /> {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>

          {/* Code area */}
          <div style={{ flex:1, display:'flex', overflow:'hidden' }}>
            {/* Gutter */}
            <div ref={lnRef} style={{ width:44, flexShrink:0, overflowY:'hidden', background:'rgba(12,15,22,0.9)', borderRight:'1px solid rgba(30,45,69,0.35)', paddingTop:10, userSelect:'none' }}>
              {lines.map((_, i) => {
                const ln = i + 1
                const li = byLine[ln] || []
                const dot = li.some(x=>x.severity==='error') ? '#fc8181' : li.some(x=>x.severity==='warning') ? '#f6ad55' : null
                return (
                  <div key={i} style={{ display:'flex', alignItems:'center', justifyContent:'flex-end', paddingRight:6, height:'1.6em' }}>
                    {dot && <div style={{ width:5, height:5, borderRadius:'50%', background:dot, marginRight:3, flexShrink:0 }} />}
                    <span style={{ color:dot||'#2d3e52', fontFamily:'monospace', fontSize:11, lineHeight:'1.6em' }}>{ln}</span>
                  </div>
                )
              })}
            </div>
            {/* Textarea */}
            <textarea ref={taRef} value={code} onChange={onCodeChange} onScroll={syncScroll} spellCheck={false}
              style={{ flex:1, background:'transparent', border:'none', outline:'none', color:'#e2e8f0', fontFamily:'"JetBrains Mono","Fira Code",monospace', fontSize:12, lineHeight:'1.6em', padding:'10px 14px', resize:'none', overflowY:'auto', whiteSpace:'pre', overflowX:'auto', caretColor:'#63b3ed', tabSize:2 }} />
          </div>

          {/* Bottom hint */}
          <div style={{ padding:'4px 12px', borderTop:'1px solid rgba(30,45,69,0.35)', background:'rgba(10,10,15,0.7)', flexShrink:0 }}>
            <span style={{ color:'#1e2d45', fontFamily:'monospace', fontSize:8 }}>
              VS Code extension → <code style={{ color:'#2d3e52' }}>sanctum/vscode-extension/</code> — mirrors your IDE code here in real-time
            </span>
          </div>
        </div>

        {/* ── RIGHT: Results ── */}
        <div style={{ width:290, flexShrink:0, display:'flex', flexDirection:'column', overflow:'hidden', background:'rgba(10,12,18,0.8)' }}>

          {/* Summary */}
          <div style={{ padding:'10px 12px', borderBottom:'1px solid rgba(30,45,69,0.5)', flexShrink:0, minHeight:80 }}>
            {analysis ? (
              <>
                <p style={{ color:'#94a3b8', fontFamily:'monospace', fontSize:9, margin:'0 0 8px', lineHeight:1.5 }}>{analysis.summary}</p>
                <div style={{ display:'flex', gap:5 }}>
                  {[['error',errCnt,'Errors'],['warning',warnCnt,'Warns'],['info',infoCnt,'Info']].map(([sev,cnt,lbl]) => {
                    const cfg = SEV[sev]; const active = filterSev===sev
                    return (
                      <button key={sev} onClick={() => setFilterSev(active?'all':sev)}
                        style={{ flex:1, padding:'5px 0', borderRadius:6, border:`1px solid ${active?cfg.color:cfg.border}`, background:active?cfg.bg:'transparent', cursor:'pointer', display:'flex', flexDirection:'column', alignItems:'center', gap:2 }}>
                        <span style={{ color:cfg.color, fontFamily:'monospace', fontSize:14, fontWeight:700 }}>{cnt}</span>
                        <span style={{ color:cfg.color, fontFamily:'monospace', fontSize:8 }}>{lbl}</span>
                      </button>
                    )
                  })}
                </div>
              </>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:8, padding:'8px 0' }}>
                {analyzing ? (
                  <><Zap size={20} color="#f6ad55" style={{ animation:'pulse 0.8s ease-in-out infinite' }} />
                  <span style={{ color:'#f6ad55', fontFamily:'monospace', fontSize:10, textAlign:'center' }}>Analyzing with Ollama AI...</span></>
                ) : isConnected ? (
                  <><CheckCircle2 size={20} color="#68d391" />
                  <span style={{ color:'#68d391', fontFamily:'monospace', fontSize:10 }}>Connected — start typing!</span></>
                ) : (
                  <><WifiOff size={20} color="#334155" />
                  <span style={{ color:'#475569', fontFamily:'monospace', fontSize:10, textAlign:'center', lineHeight:1.5 }}>
                    {status==='error' ? 'Backend offline\nStart Spring Boot + Ollama' : 'Click Connect'}
                  </span></>
                )}
              </div>
            )}
          </div>

          {/* Issues list */}
          <div style={{ flex:1, overflowY:'auto', padding:'8px 10px', display:'flex', flexDirection:'column', gap:6 }}>
            {filtered.length===0 && analysis && !analyzing && (
              <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', height:'100%', gap:10 }}>
                <CheckCircle2 size={32} color="#68d391" strokeWidth={1} />
                <p style={{ color:'#68d391', fontFamily:'monospace', fontSize:11, textAlign:'center' }}>
                  {filterSev==='all' ? 'No issues! Clean code 🎉' : `No ${filterSev}s`}
                </p>
                <p style={{ color:'#334155', fontFamily:'monospace', fontSize:9 }}>Score: {score}/100</p>
              </div>
            )}

            {filtered.map((iss, idx) => {
              const cfg = SEV[iss.severity]||SEV.info; const { Icon } = cfg; const open = expandedIdx===idx
              return (
                <div key={idx} onClick={() => setExpandedIdx(open?null:idx)}
                  style={{ borderRadius:8, padding:'8px 10px', background:cfg.bg, border:`1px solid ${cfg.border}`, cursor:'pointer' }}>
                  <div style={{ display:'flex', alignItems:'flex-start', gap:7 }}>
                    <Icon size={12} color={cfg.color} style={{ flexShrink:0, marginTop:2 }} />
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:3 }}>
                        <span style={{ color:cfg.color, fontFamily:'monospace', fontSize:9, fontWeight:700 }}>Line {iss.line}</span>
                        <div style={{ display:'flex', gap:4, alignItems:'center' }}>
                          <span style={{ color:cfg.color, fontFamily:'monospace', fontSize:8, padding:'1px 5px', borderRadius:3, background:`${cfg.color}20` }}>{iss.severity}</span>
                          {open ? <ChevronUp size={9} color={cfg.color} /> : <ChevronDown size={9} color={cfg.color} />}
                        </div>
                      </div>
                      <p style={{ color:'#e2e8f0', fontFamily:'monospace', fontSize:10, margin:0, lineHeight:1.45, wordBreak:'break-word' }}>{iss.message}</p>
                    </div>
                  </div>
                  {open && iss.suggestion && (
                    <div style={{ marginTop:8, paddingTop:8, borderTop:`1px solid ${cfg.border}` }}>
                      <div style={{ display:'flex', gap:6 }}>
                        <Lightbulb size={10} color="#f6ad55" style={{ flexShrink:0, marginTop:1 }} />
                        <p style={{ color:'#94a3b8', fontFamily:'monospace', fontSize:10, margin:0, lineHeight:1.5 }}>{iss.suggestion}</p>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}

            {/* Quick fixes */}
            {analysis?.quickFixes?.length>0 && filterSev==='all' && (
              <div style={{ marginTop:4, padding:'10px', borderRadius:8, background:'rgba(99,179,237,0.05)', border:'1px solid rgba(99,179,237,0.15)' }}>
                <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:6 }}>
                  <Terminal size={10} color="#63b3ed" />
                  <span style={{ color:'#63b3ed', fontFamily:'monospace', fontSize:9, letterSpacing:'0.12em' }}>QUICK FIXES</span>
                </div>
                {analysis.quickFixes.map((fix,i) => (
                  <p key={i} style={{ color:'#8892a4', fontFamily:'monospace', fontSize:10, margin:'3px 0', lineHeight:1.4 }}>→ {fix}</p>
                ))}
              </div>
            )}

            {/* Score history */}
            {history.length>1 && filterSev==='all' && (
              <div style={{ marginTop:4, padding:'10px', borderRadius:8, background:'rgba(22,29,46,0.4)', border:'1px solid rgba(30,45,69,0.4)' }}>
                <p style={{ color:'#334155', fontFamily:'monospace', fontSize:9, marginBottom:6 }}>SCORE HISTORY</p>
                <div style={{ display:'flex', gap:4 }}>
                  {history.map((h,i) => {
                    const sc=h.score||0; const c=sc>=80?'#68d391':sc>=55?'#f6ad55':'#fc8181'
                    return (
                      <div key={i} style={{ flex:1, textAlign:'center', padding:'4px 2px', borderRadius:5, background:`${c}10`, border:`1px solid ${c}30` }}>
                        <span style={{ color:c, fontFamily:'monospace', fontSize:9, fontWeight:700 }}>{sc}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div style={{ padding:'5px 12px', borderTop:'1px solid rgba(30,45,69,0.4)', background:'rgba(10,10,15,0.7)', flexShrink:0 }}>
            <p style={{ color:'#1e2d45', fontFamily:'monospace', fontSize:8, margin:0 }}>
              {isConnected ? `WS connected · ${clients} client(s) · debounce 800ms` : `ws://${window.location.host}/ws/code-monitor`}
            </p>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin  { to{transform:rotate(360deg)} }
        @keyframes pulse { 0%,100%{opacity:1}50%{opacity:0.3} }
        textarea::-webkit-scrollbar{width:4px;height:4px}
        textarea::-webkit-scrollbar-track{background:transparent}
        textarea::-webkit-scrollbar-thumb{background:#1e2d45;border-radius:2px}
      `}</style>
    </div>
  )
}
