import { useCallback, useRef } from 'react'
import useStore from '../store/useStore'
import { ModelCategory, ModelManager, EventBus } from '@runanywhere/web'
import { TextGeneration, VLMWorkerBridge } from '@runanywhere/web-llamacpp'
import { initSDK } from '../runanywhere'

/**
 * useStream — handles AI streaming using RunAnywhere web-sdk (100% offline, no Ollama needed)
 * - Text queries → LFM2 350M (LLM)
 * - Screen queries → LFM2-VL 450M (VLM / Vision)
 */
const useStream = () => {
  const {
    addMessage,
    updateLastAssistantMessage,
    setIsStreaming,
    isStreaming,
    currentFrame,
    isScreenSharing,
    setModelState,
    setModelProgress,
  } = useStore()

  const loadingRef = useRef(false)

  /** Ensure LLM is downloaded and loaded */
  const ensureLLM = async () => {
    const category = ModelCategory.Language
    if (ModelManager.getLoadedModel(category)) return true
    if (loadingRef.current) return false
    loadingRef.current = true

    try {
      setModelState('downloading')
      setModelProgress(0)

      const models = ModelManager.getModels().filter(m => m.modality === category)
      if (!models.length) throw new Error('No LLM model registered')

      const model = models[0]
      if (model.status !== 'downloaded' && model.status !== 'loaded') {
        const unsub = EventBus.shared.on('model.downloadProgress', (evt) => {
          if (evt.modelId === model.id) setModelProgress(evt.progress ?? 0)
        })
        await ModelManager.downloadModel(model.id)
        unsub()
      }

      setModelState('loading')
      const ok = await ModelManager.loadModel(model.id)
      if (ok) { setModelState('ready'); return true }
      throw new Error('Failed to load LLM')
    } catch (e) {
      setModelState('error')
      return false
    } finally {
      loadingRef.current = false
    }
  }

  /** Ensure VLM is downloaded and loaded */
  const ensureVLM = async () => {
    const category = ModelCategory.Multimodal
    if (ModelManager.getLoadedModel(category) && VLMWorkerBridge.shared.isModelLoaded) return true
    if (loadingRef.current) return false
    loadingRef.current = true

    try {
      setModelState('downloading')
      setModelProgress(0)

      const models = ModelManager.getModels().filter(m => m.modality === category)
      if (!models.length) throw new Error('No VLM model registered')

      const model = models[0]
      if (model.status !== 'downloaded' && model.status !== 'loaded') {
        const unsub = EventBus.shared.on('model.downloadProgress', (evt) => {
          if (evt.modelId === model.id) setModelProgress(evt.progress ?? 0)
        })
        await ModelManager.downloadModel(model.id)
        unsub()
      }

      setModelState('loading')
      const ok = await ModelManager.loadModel(model.id)
      if (ok) { setModelState('ready'); return true }
      throw new Error('Failed to load VLM')
    } catch (e) {
      setModelState('error')
      return false
    } finally {
      loadingRef.current = false
    }
  }

  const sendQuery = useCallback(async (userText) => {
    if (isStreaming || !userText.trim()) return

    const screenshot = isScreenSharing ? currentFrame : null

    addMessage('user', userText, !!screenshot)
    addMessage('assistant', '')
    setIsStreaming(true)

    try {
      // Initialize SDK on first use
      await initSDK()

      if (screenshot) {
        // ── Vision mode: use VLM ──────────────────────────────────────────
        console.log('[SANCTUM] Using VLM (screen mode)')
        const ok = await ensureVLM()
        if (!ok) {
          updateLastAssistantMessage('❌ Failed to load vision model. Please try again.')
          return
        }

        // Convert base64 screenshot to pixel data for VLM
        const img = new Image()
        await new Promise((res, rej) => {
          img.onload = res
          img.onerror = rej
          img.src = screenshot
        })

        const canvas = document.createElement('canvas')
        const DIM = 256
        canvas.width = DIM
        canvas.height = DIM
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, DIM, DIM)
        const imageData = ctx.getImageData(0, 0, DIM, DIM)

        // Convert RGBA to RGB
        const rgba = imageData.data
        const rgb = new Uint8Array(DIM * DIM * 3)
        for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
          rgb[j] = rgba[i]
          rgb[j + 1] = rgba[i + 1]
          rgb[j + 2] = rgba[i + 2]
        }

        const result = await VLMWorkerBridge.shared.process(rgb, DIM, DIM, userText, {
          maxTokens: 200,
          temperature: 0.7,
        })

        updateLastAssistantMessage(result.text || '(no response)')

      } else {
        // ── Text mode: use LLM ────────────────────────────────────────────
        console.log('[SANCTUM] Using LLM (text mode)')
        const ok = await ensureLLM()
        if (!ok) {
          updateLastAssistantMessage('❌ Failed to load AI model. Please try again.')
          return
        }

        const { stream, result: resultPromise } = await TextGeneration.generateStream(userText, {
          maxTokens: 512,
          temperature: 0.7,
        })

        let accumulated = ''
        for await (const token of stream) {
          accumulated += token
          updateLastAssistantMessage(accumulated)
        }

        const result = await resultPromise
        updateLastAssistantMessage(result.text || accumulated)
      }

    } catch (err) {
      console.error('[SANCTUM] AI error:', err)
      updateLastAssistantMessage(
        `❌ Error: ${err.message}\n\nMake sure you're using Chrome/Edge 96+ with a stable internet connection for the first model download.`
      )
    } finally {
      setIsStreaming(false)
    }
  }, [isStreaming, currentFrame, isScreenSharing, addMessage, updateLastAssistantMessage, setIsStreaming])

  return { sendQuery, isStreaming }
}

export default useStream
