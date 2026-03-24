import { create } from 'zustand'

const useStore = create((set, get) => ({

  // ─── Screen Share ─────────────────────────────────
  currentFrame: null,
  isScreenSharing: false,
  screenStream: null,
  setCurrentFrame: (frame) => set({ currentFrame: frame }),
  setIsScreenSharing: (val) => set({ isScreenSharing: val }),
  setScreenStream: (stream) => set({ screenStream: stream }),

  // ─── Voice Recording ──────────────────────────────
  isRecording: false,
  setIsRecording: (val) => set({ isRecording: val }),

  // ─── RunAnywhere / SDK Status ─────────────────────
  isOllamaConnected: false,
  availableModels: [],
  setIsOllamaConnected: (val) => set({ isOllamaConnected: val }),
  setAvailableModels: (models) => set({ availableModels: models }),

  modelState: 'idle',
  modelProgress: 0,
  setModelState: (s) => set({ modelState: s }),
  setModelProgress: (p) => set({ modelProgress: p }),

  // ─── Chat Messages ────────────────────────────────
  messages: [],

  addMessage: (role, content, hasScreenshot = false) => {
    const msg = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      role,
      content,
      timestamp: new Date(),
      hasScreenshot,
    }
    set((state) => ({ messages: [...state.messages, msg] }))
    return msg.id
  },

  updateLastAssistantMessage: (content) => {
    set((state) => {
      const msgs = [...state.messages]
      for (let i = msgs.length - 1; i >= 0; i--) {
        if (msgs[i].role === 'assistant') {
          msgs[i] = { ...msgs[i], content }
          return { messages: msgs }
        }
      }
      return { messages: msgs }
    })
  },

  updateLastUserMessage: (content) => {
    set((state) => {
      const msgs = [...state.messages]
      for (let i = msgs.length - 1; i >= 0; i--) {
        if (msgs[i].role === 'user') {
          msgs[i] = { ...msgs[i], content }
          return { messages: msgs }
        }
      }
      return { messages: msgs }
    })
  },

  clearMessages: () => set({ messages: [] }),

  // ─── Sessions ────────────────────────────────────
  sessions: [],

  initSession: () => {
    const id = `session-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
    set({ currentSessionId: id })
    return id
  },

  addSession: (session) => {
    set((state) => ({ sessions: [session, ...state.sessions] }))
  },

  removeSession: (sessionId) => {
    set((state) => ({ sessions: state.sessions.filter(s => s.id !== sessionId) }))
  },

  currentSessionId: null,
  setCurrentSessionId: (id) => set({ currentSessionId: id }),

  // ─── Streaming ────────────────────────────────────
  isStreaming: false,
  setIsStreaming: (val) => set({ isStreaming: val }),

  // ─── Active Panel ────────────────────────────────
  activePanel: 'chat',
  setActivePanel: (panel) => set({ activePanel: panel }),

  // ─── MOOD TRACKER ─────────────────────────────────
  moodEntries: [],

  addMoodEntry: (entry) => {
    const id = `mood-${Date.now()}`
    const newEntry = { id, timestamp: new Date(), ...entry }
    set((state) => ({ moodEntries: [newEntry, ...state.moodEntries] }))
    return id
  },

  deleteMoodEntry: (id) => {
    set((state) => ({ moodEntries: state.moodEntries.filter(e => e.id !== id) }))
  },

  // ─── DOCUMENT CHAT ────────────────────────────────
  loadedDoc: null,
  setLoadedDoc: (doc) => set({ loadedDoc: doc }),
  clearLoadedDoc: () => set({ loadedDoc: null }),

  docMessages: [],
  addDocMessage: (role, content) => {
    const msg = {
      id: `docmsg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role,
      content,
      timestamp: new Date(),
    }
    set((state) => ({ docMessages: [...state.docMessages, msg] }))
    return msg.id
  },
  updateLastDocAssistantMessage: (content) => {
    set((state) => {
      const msgs = [...state.docMessages]
      for (let i = msgs.length - 1; i >= 0; i--) {
        if (msgs[i].role === 'assistant') {
          msgs[i] = { ...msgs[i], content }
          return { docMessages: msgs }
        }
      }
      return { docMessages: msgs }
    })
  },
  clearDocMessages: () => set({ docMessages: [] }),

  // ─── SMART RECAP ──────────────────────────────────
  recapText: '',
  recapGeneratedAt: null,
  setRecap: (text) => set({ recapText: text, recapGeneratedAt: new Date() }),
  clearRecap: () => set({ recapText: '', recapGeneratedAt: null }),

  // ─── PANIC WIPE ───────────────────────────────────
  panicWipe: () => {
    set({
      messages: [],
      sessions: [],
      currentSessionId: null,
      moodEntries: [],
      loadedDoc: null,
      docMessages: [],
      recapText: '',
      recapGeneratedAt: null,
      isStreaming: false,
      isRecording: false,
      activePanel: 'chat',
    })
  },
}))

export default useStore
