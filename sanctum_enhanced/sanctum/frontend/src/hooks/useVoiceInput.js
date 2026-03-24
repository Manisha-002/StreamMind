import { useRef, useCallback, useState, useEffect } from 'react'
import useStore from '../store/useStore'
import { ModelCategory, ModelManager, AudioCapture, AudioPlayback, SpeechActivity } from '@runanywhere/web'
import { VAD } from '@runanywhere/web-onnx'
import { VoicePipeline } from '@runanywhere/web'
import { initSDK } from '../runanywhere'

/**
 * useVoiceInput — Voice recording + AI response using RunAnywhere SDK
 * @param {boolean} moodMode - if true, only transcribes (no LLM/TTS pipeline)
 *   Used by MoodTracker to capture voice journal entries.
 */
const useVoiceInput = (moodMode = false) => {
  const {
    setIsRecording,
    isRecording,
    addMessage,
    setIsStreaming,
    updateLastAssistantMessage,
    setModelState,
    setModelProgress,
  } = useStore()

  const [recordingSeconds, setRecordingSeconds] = useState(0)
  const [transcribedText, setTranscribedText] = useState('')
  const timerRef = useRef(null)
  const micRef = useRef(null)
  const pipelineRef = useRef(null)
  const vadUnsubRef = useRef(null)
  const loadingRef = useRef(false)

  useEffect(() => {
    return () => {
      micRef.current?.stop()
      vadUnsubRef.current?.()
    }
  }, [])

  const ensureVoiceModels = async () => {
    if (loadingRef.current) return false
    loadingRef.current = true

    const categories = moodMode
      ? [ModelCategory.Audio, ModelCategory.SpeechRecognition]
      : [ModelCategory.Audio, ModelCategory.SpeechRecognition, ModelCategory.Language, ModelCategory.SpeechSynthesis]

    try {
      setModelState('downloading')

      for (const category of categories) {
        if (ModelManager.getLoadedModel(category)) continue

        const models = ModelManager.getModels().filter(m => m.modality === category)
        if (!models.length) throw new Error(`No model for category: ${category}`)

        const model = models[0]
        if (model.status !== 'downloaded' && model.status !== 'loaded') {
          const { EventBus } = await import('@runanywhere/web')
          const unsub = EventBus.shared.on('model.downloadProgress', (evt) => {
            if (evt.modelId === model.id) setModelProgress(evt.progress ?? 0)
          })
          await ModelManager.downloadModel(model.id)
          unsub()
        }

        setModelState('loading')
        const ok = await ModelManager.loadModel(model.id, { coexist: true })
        if (!ok) throw new Error(`Failed to load model: ${model.id}`)
      }

      setModelState('ready')
      return true
    } catch (e) {
      console.error('[Voice] Model load error:', e)
      setModelState('error')
      return false
    } finally {
      loadingRef.current = false
    }
  }

  const processSpeech = useCallback(async (audioData) => {
    if (!pipelineRef.current) {
      pipelineRef.current = new VoicePipeline()
    }

    micRef.current?.stop()
    vadUnsubRef.current?.()
    setIsStreaming(true)

    if (!moodMode) {
      addMessage('user', '🎤 Voice message (transcribing...)', false)
      addMessage('assistant', '')
    }

    try {
      await pipelineRef.current.processTurn(audioData, {
        maxTokens: moodMode ? 1 : 150,
        temperature: 0.7,
        systemPrompt: 'You are SANCTUM, a helpful screen-aware AI assistant. Keep responses concise — 1-3 sentences.',
      }, {
        onTranscription: (text) => {
          if (moodMode) {
            setTranscribedText(text)
          } else {
            updateLastAssistantMessage('')
            useStore.getState().updateLastUserMessage(`🎤 ${text}`)
          }
        },
        onResponseToken: (_token, accumulated) => {
          if (!moodMode) updateLastAssistantMessage(accumulated)
        },
        onResponseComplete: (text) => {
          if (!moodMode) updateLastAssistantMessage(text)
        },
        onSynthesisComplete: async (audio, sampleRate) => {
          if (!moodMode) {
            const player = new AudioPlayback({ sampleRate })
            await player.play(audio, sampleRate)
            player.dispose()
          }
        },
      })
    } catch (err) {
      console.error('[Voice] Pipeline error:', err)
      if (!moodMode) updateLastAssistantMessage(`❌ Voice error: ${err.message}`)
    } finally {
      setIsStreaming(false)
    }
  }, [addMessage, updateLastAssistantMessage, setIsStreaming, moodMode])

  const startRecording = useCallback(async () => {
    if (isRecording) return

    try {
      await initSDK()

      const requiredCategories = moodMode
        ? [ModelCategory.Audio, ModelCategory.SpeechRecognition]
        : [ModelCategory.Audio, ModelCategory.SpeechRecognition, ModelCategory.Language, ModelCategory.SpeechSynthesis]

      const modelsReady = requiredCategories.every(cat => ModelManager.getLoadedModel(cat))

      if (!modelsReady) {
        const ok = await ensureVoiceModels()
        if (!ok) {
          alert('Failed to load voice models. Please try again.')
          return
        }
      }

      setIsRecording(true)
      setRecordingSeconds(0)
      setTranscribedText('')
      timerRef.current = setInterval(() => setRecordingSeconds(s => s + 1), 1000)

      const mic = new AudioCapture({ sampleRate: 16000 })
      micRef.current = mic

      VAD.reset()

      vadUnsubRef.current = VAD.onSpeechActivity((activity) => {
        if (activity === SpeechActivity.Ended) {
          const segment = VAD.popSpeechSegment()
          if (segment && segment.samples.length > 1600) {
            stopRecordingInternal()
            processSpeech(segment.samples)
          }
        }
      })

      await mic.start(
        (chunk) => { VAD.processSamples(chunk) },
        (_level) => {}
      )

    } catch (err) {
      console.error('[Voice] Start error:', err)
      if (err.name === 'NotAllowedError') {
        alert('Microphone permission denied. Please allow mic access.')
      } else {
        alert('Failed to start voice: ' + err.message)
      }
      setIsRecording(false)
      clearInterval(timerRef.current)
    }
  }, [isRecording, processSpeech, moodMode])

  const stopRecordingInternal = () => {
    micRef.current?.stop()
    vadUnsubRef.current?.()
    clearInterval(timerRef.current)
    setIsRecording(false)
    setRecordingSeconds(0)
  }

  const stopRecording = useCallback(() => {
    stopRecordingInternal()
  }, [setIsRecording])

  return {
    startRecording,
    stopRecording,
    isRecording,
    recordingSeconds,
    transcribedText,
  }
}

export default useVoiceInput
