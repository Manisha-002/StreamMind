/**
 * SANCTUM Code Monitor — VS Code Extension
 * 
 * Connects to SANCTUM backend via WebSocket.
 * Sends code on every keystroke (debounced 800ms).
 * Shows AI errors as:
 *   1. VS Code red/yellow underlines (diagnostics)
 *   2. VS Code notifications (popups)
 *   3. Status bar indicator
 * 
 * Also broadcasts to Sanctum browser panel via backend.
 */

const vscode = require('vscode')
const WebSocket = require('ws')

// ── State ─────────────────────────────────────────────────────────────────────
let ws = null
let statusBarItem = null
let diagnosticCollection = null
let debounceTimer = null
let autoAnalyze = true
let isConnected = false
let lastAnalysis = null

// ── Activate ──────────────────────────────────────────────────────────────────
function activate(context) {
  console.log('SANCTUM Code Monitor activating...')

  // Create diagnostic collection (underlines in editor)
  diagnosticCollection = vscode.languages.createDiagnosticCollection('sanctum')
  context.subscriptions.push(diagnosticCollection)

  // Create status bar item (bottom of VS Code)
  statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100)
  statusBarItem.command = 'sanctum.connect'
  statusBarItem.text = '$(shield) SANCTUM'
  statusBarItem.tooltip = 'Click to connect SANCTUM Code Monitor'
  statusBarItem.show()
  context.subscriptions.push(statusBarItem)

  // Register commands
  context.subscriptions.push(
    vscode.commands.registerCommand('sanctum.connect', connectToSanctum),
    vscode.commands.registerCommand('sanctum.disconnect', disconnect),
    vscode.commands.registerCommand('sanctum.analyzeNow', analyzeCurrentFile),
    vscode.commands.registerCommand('sanctum.toggleAutoAnalyze', toggleAutoAnalyze)
  )

  // Listen to text document changes
  context.subscriptions.push(
    vscode.workspace.onDidChangeTextDocument(onDocumentChange),
    vscode.window.onDidChangeActiveTextEditor(onEditorChange)
  )

  // Auto-connect on startup
  connectToSanctum()
}

// ── WebSocket Connection ──────────────────────────────────────────────────────
function connectToSanctum() {
  const config = vscode.workspace.getConfiguration('sanctum')
  const url = config.get('serverUrl', 'ws://localhost:8080/ws/code-monitor')

  if (ws) {
    ws.close()
    ws = null
  }

  updateStatusBar('connecting')
  console.log(`[SANCTUM] Connecting to ${url}`)

  try {
    ws = new WebSocket(url)

    ws.on('open', () => {
      isConnected = true
      console.log('[SANCTUM] Connected!')
      updateStatusBar('connected')

      // Identify as VS Code client
      sendWs({ type: 'identify', client: 'vscode' })

      vscode.window.showInformationMessage(
        '$(shield) SANCTUM Code Monitor connected! AI analysis active.',
        'Analyze Now'
      ).then(choice => {
        if (choice === 'Analyze Now') analyzeCurrentFile()
      })

      // Analyze current file immediately
      analyzeCurrentFile()
    })

    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString())
        handleServerMessage(msg)
      } catch (e) {
        console.error('[SANCTUM] Parse error:', e)
      }
    })

    ws.on('close', () => {
      isConnected = false
      updateStatusBar('disconnected')
      console.log('[SANCTUM] Disconnected')
      // Auto-reconnect after 5s
      setTimeout(() => {
        if (!isConnected) connectToSanctum()
      }, 5000)
    })

    ws.on('error', (err) => {
      isConnected = false
      updateStatusBar('error')
      console.error('[SANCTUM] WebSocket error:', err.message)
      if (err.message.includes('ECONNREFUSED')) {
        vscode.window.showWarningMessage(
          '$(shield) SANCTUM: Cannot connect. Make sure Spring Boot backend is running on port 8080.',
          'Retry'
        ).then(c => { if (c === 'Retry') connectToSanctum() })
      }
    })

  } catch (e) {
    console.error('[SANCTUM] Connection failed:', e)
    updateStatusBar('error')
  }
}

function disconnect() {
  if (ws) {
    ws.close()
    ws = null
  }
  isConnected = false
  updateStatusBar('disconnected')
  diagnosticCollection.clear()
  vscode.window.showInformationMessage('$(shield) SANCTUM Code Monitor disconnected.')
}

// ── Handle Server Messages ────────────────────────────────────────────────────
function handleServerMessage(msg) {
  switch (msg.type) {
    case 'analysis_result':
      handleAnalysisResult(msg.data)
      break
    case 'analyzing':
      updateStatusBar('analyzing', msg.data?.filename)
      break
    case 'connected':
      console.log('[SANCTUM] Server confirmed connection:', msg.data?.sessionId)
      break
    case 'error':
      console.error('[SANCTUM] Server error:', msg.data?.message)
      break
    case 'pong':
      break
    default:
      console.log('[SANCTUM] Unknown message:', msg.type)
  }
}

function handleAnalysisResult(data) {
  lastAnalysis = data
  const issues = data.issues || []
  const score  = data.score || 100
  const hasErrors = data.hasErrors || false

  // Update status bar
  updateStatusBar('done', null, issues.length, score)

  // Get active editor
  const editor = vscode.window.activeTextEditor
  if (!editor) return

  // ── 1. VS Code Diagnostics (red/yellow underlines) ──────────────────────
  const diagnostics = []

  issues.forEach(issue => {
    const lineIdx = Math.max(0, (issue.line || 1) - 1)
    const doc = editor.document
    if (lineIdx >= doc.lineCount) return

    const line = doc.lineAt(lineIdx)
    const range = new vscode.Range(
      lineIdx, 0,
      lineIdx, line.text.length || 1
    )

    const severity = issue.severity === 'error'
      ? vscode.DiagnosticSeverity.Error
      : issue.severity === 'warning'
        ? vscode.DiagnosticSeverity.Warning
        : vscode.DiagnosticSeverity.Information

    const diag = new vscode.Diagnostic(
      range,
      `[SANCTUM] ${issue.message}\n💡 ${issue.suggestion || 'See SANCTUM panel for details'}`,
      severity
    )
    diag.source = 'SANCTUM AI'
    diag.code = issue.severity
    diagnostics.push(diag)
  })

  diagnosticCollection.set(editor.document.uri, diagnostics)

  // ── 2. Notifications for errors ─────────────────────────────────────────
  const config = vscode.workspace.getConfiguration('sanctum')
  if (config.get('showNotifications', true)) {
    const errors   = issues.filter(i => i.severity === 'error')
    const warnings = issues.filter(i => i.severity === 'warning')

    if (errors.length > 0) {
      const first = errors[0]
      vscode.window.showErrorMessage(
        `$(shield) SANCTUM: ${errors.length} error(s) found | Line ${first.line}: ${first.message}`,
        'Fix: ' + (first.suggestion || 'See panel'),
        'Show All'
      ).then(choice => {
        if (choice === 'Show All') showAnalysisQuickPick(issues)
        else if (choice && choice.startsWith('Fix:')) {
          // Jump to error line
          const editor = vscode.window.activeTextEditor
          if (editor) {
            const pos = new vscode.Position(Math.max(0, first.line - 1), 0)
            editor.selection = new vscode.Selection(pos, pos)
            editor.revealRange(new vscode.Range(pos, pos))
          }
        }
      })
    } else if (warnings.length > 0) {
      vscode.window.showWarningMessage(
        `$(shield) SANCTUM: ${warnings.length} warning(s) | Score: ${score}/100`,
        'Review'
      ).then(c => { if (c === 'Review') showAnalysisQuickPick(issues) })
    } else if (issues.length === 0) {
      vscode.window.setStatusBarMessage(`$(shield) SANCTUM: Code looks clean! Score ${score}/100`, 3000)
    }
  }
}

// ── Quick Pick — Show all issues ─────────────────────────────────────────────
function showAnalysisQuickPick(issues) {
  const items = issues.map(issue => ({
    label: `$(${issue.severity === 'error' ? 'error' : issue.severity === 'warning' ? 'warning' : 'info'}) Line ${issue.line}: ${issue.message}`,
    description: issue.suggestion || '',
    detail: `Severity: ${issue.severity}`,
    line: issue.line,
  }))

  vscode.window.showQuickPick(items, {
    placeHolder: 'SANCTUM AI Issues — select to jump to line',
    matchOnDescription: true,
  }).then(selected => {
    if (selected && selected.line) {
      const editor = vscode.window.activeTextEditor
      if (editor) {
        const pos = new vscode.Position(Math.max(0, selected.line - 1), 0)
        editor.selection = new vscode.Selection(pos, pos)
        editor.revealRange(new vscode.Range(pos, pos), vscode.TextEditorRevealType.InCenter)
      }
    }
  })
}

// ── Code Change Listeners ─────────────────────────────────────────────────────
function onDocumentChange(event) {
  if (!isConnected || !autoAnalyze) return
  const doc = event.document
  if (doc.uri.scheme !== 'file') return // skip non-file documents

  // Debounce — send after 800ms of no typing
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    sendCodeUpdate(doc)
  }, 800)
}

function onEditorChange(editor) {
  if (!editor || !isConnected) return
  sendCodeUpdate(editor.document)
}

function sendCodeUpdate(doc) {
  if (!isConnected || !ws) return
  const editor = vscode.window.activeTextEditor
  const cursorLine = editor ? editor.selection.active.line + 1 : 0

  sendWs({
    type: 'code_update',
    code: doc.getText(),
    language: doc.languageId,
    filename: doc.fileName.split(/[\\/]/).pop(),
    cursorLine,
  })
}

function analyzeCurrentFile() {
  const editor = vscode.window.activeTextEditor
  if (!editor) {
    vscode.window.showWarningMessage('SANCTUM: No file open to analyze.')
    return
  }
  if (!isConnected) {
    vscode.window.showWarningMessage('SANCTUM: Not connected. Connecting...')
    connectToSanctum()
    return
  }
  sendCodeUpdate(editor.document)
}

function toggleAutoAnalyze() {
  autoAnalyze = !autoAnalyze
  vscode.window.showInformationMessage(
    `$(shield) SANCTUM Auto-Analyze: ${autoAnalyze ? 'ON' : 'OFF'}`
  )
  updateStatusBar(isConnected ? 'connected' : 'disconnected')
}

// ── Status Bar ─────────────────────────────────────────────────────────────
function updateStatusBar(state, filename, issueCount, score) {
  if (!statusBarItem) return
  switch (state) {
    case 'connecting':
      statusBarItem.text = '$(sync~spin) SANCTUM: Connecting...'
      statusBarItem.backgroundColor = undefined
      statusBarItem.tooltip = 'Connecting to SANCTUM backend...'
      break
    case 'connected':
      statusBarItem.text = `$(shield) SANCTUM ${autoAnalyze ? '● LIVE' : '○ PAUSED'}`
      statusBarItem.backgroundColor = undefined
      statusBarItem.tooltip = 'SANCTUM Code Monitor active. Click to disconnect.'
      statusBarItem.command = 'sanctum.disconnect'
      break
    case 'analyzing':
      statusBarItem.text = `$(sync~spin) SANCTUM: Analyzing${filename ? ' ' + filename : ''}...`
      statusBarItem.backgroundColor = undefined
      break
    case 'done':
      const hasIssues = (issueCount || 0) > 0
      statusBarItem.text = hasIssues
        ? `$(shield) SANCTUM: ${issueCount} issue(s) | ${score}/100`
        : `$(shield) SANCTUM: Clean ✓ ${score}/100`
      statusBarItem.backgroundColor = hasIssues
        ? new vscode.ThemeColor('statusBarItem.warningBackground')
        : undefined
      statusBarItem.tooltip = 'Click to see all issues'
      statusBarItem.command = 'sanctum.analyzeNow'
      break
    case 'disconnected':
      statusBarItem.text = '$(shield) SANCTUM: Disconnected'
      statusBarItem.backgroundColor = undefined
      statusBarItem.tooltip = 'Click to reconnect SANCTUM'
      statusBarItem.command = 'sanctum.connect'
      break
    case 'error':
      statusBarItem.text = '$(shield) SANCTUM: Error'
      statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.errorBackground')
      statusBarItem.tooltip = 'SANCTUM connection error. Click to retry.'
      statusBarItem.command = 'sanctum.connect'
      break
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function sendWs(data) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(data))
  }
}

function deactivate() {
  if (ws) ws.close()
  if (diagnosticCollection) diagnosticCollection.clear()
}

module.exports = { activate, deactivate }
