import { useEffect } from 'react'
import useStore from '../store/useStore'
import { initSDK, ModelCategory, ModelManager } from '../runanywhere'

/**
 * useRunAnywhereStatus — replaces useOllamaStatus
 * Initializes the RunAnywhere SDK on mount and updates store status.
 * No polling needed — SDK is local, always "connected".
 */
const useRunAnywhereStatus = () => {
  const { setIsOllamaConnected, setAvailableModels } = useStore()

  useEffect(() => {
    let cancelled = false

    const init = async () => {
      try {
        await initSDK()
        if (cancelled) return

        // SDK initialized successfully — mark as "connected"
        setIsOllamaConnected(true)

        // Show available models from catalog
        const models = ModelManager.getModels().map(m => m.name)
        setAvailableModels(models)

        console.log('[SANCTUM] RunAnywhere SDK ready. Models:', models)
      } catch (err) {
        console.error('[SANCTUM] SDK init failed:', err)
        if (!cancelled) {
          setIsOllamaConnected(false)
          setAvailableModels([])
        }
      }
    }

    init()

    return () => { cancelled = true }
  }, [setIsOllamaConnected, setAvailableModels])
}

export default useRunAnywhereStatus
