/**
 * RunAnywhere SDK initialization for SANCTUM
 * Replaces Ollama — all AI runs locally in the browser via WebAssembly.
 * No server needed, no API key needed.
 */

import {
  RunAnywhere,
  SDKEnvironment,
  ModelManager,
  ModelCategory,
  LLMFramework,
} from '@runanywhere/web'

import { LlamaCPP, VLMWorkerBridge } from '@runanywhere/web-llamacpp'
import { ONNX } from '@runanywhere/web-onnx'

// Vite bundles the worker as a standalone JS chunk
// @ts-ignore
import vlmWorkerUrl from './workers/vlm-worker?worker&url'

// ---------------------------------------------------------------------------
// Model catalog
// ---------------------------------------------------------------------------
const MODELS = [
  // LLM — fast text chat model
  {
    id: 'lfm2-350m-q4_k_m',
    name: 'LFM2 350M (Chat)',
    repo: 'LiquidAI/LFM2-350M-GGUF',
    files: ['LFM2-350M-Q4_K_M.gguf'],
    framework: LLMFramework.LlamaCpp,
    modality: ModelCategory.Language,
    memoryRequirement: 250_000_000,
  },
  // VLM — vision model (for screen analysis)
  {
    id: 'lfm2-vl-450m-q4_0',
    name: 'LFM2-VL 450M (Vision)',
    repo: 'runanywhere/LFM2-VL-450M-GGUF',
    files: ['LFM2-VL-450M-Q4_0.gguf', 'mmproj-LFM2-VL-450M-Q8_0.gguf'],
    framework: LLMFramework.LlamaCpp,
    modality: ModelCategory.Multimodal,
    memoryRequirement: 500_000_000,
  },
  // STT — speech to text
  {
    id: 'sherpa-onnx-whisper-tiny.en',
    name: 'Whisper Tiny English',
    url: 'https://huggingface.co/runanywhere/sherpa-onnx-whisper-tiny.en/resolve/main/sherpa-onnx-whisper-tiny.en.tar.gz',
    framework: LLMFramework.ONNX,
    modality: ModelCategory.SpeechRecognition,
    memoryRequirement: 105_000_000,
    artifactType: 'archive',
  },
  // TTS — text to speech
  {
    id: 'vits-piper-en_US-lessac-medium',
    name: 'Piper TTS US English',
    url: 'https://huggingface.co/runanywhere/vits-piper-en_US-lessac-medium/resolve/main/vits-piper-en_US-lessac-medium.tar.gz',
    framework: LLMFramework.ONNX,
    modality: ModelCategory.SpeechSynthesis,
    memoryRequirement: 65_000_000,
    artifactType: 'archive',
  },
  // VAD — voice activity detection
  {
    id: 'silero-vad-v5',
    name: 'Silero VAD v5',
    url: 'https://huggingface.co/runanywhere/silero-vad-v5/resolve/main/silero_vad.onnx',
    files: ['silero_vad.onnx'],
    framework: LLMFramework.ONNX,
    modality: ModelCategory.Audio,
    memoryRequirement: 5_000_000,
  },
]

// ---------------------------------------------------------------------------
// Initialization
// ---------------------------------------------------------------------------
let _initPromise = null

export async function initSDK() {
  if (_initPromise) return _initPromise

  _initPromise = (async () => {
    await RunAnywhere.initialize({
      environment: SDKEnvironment.Development,
      debug: false,
    })

    await LlamaCPP.register()
    await ONNX.register()

    RunAnywhere.registerModels(MODELS)

    VLMWorkerBridge.shared.workerUrl = vlmWorkerUrl
    RunAnywhere.setVLMLoader({
      get isInitialized() { return VLMWorkerBridge.shared.isInitialized },
      init: () => VLMWorkerBridge.shared.init(),
      loadModel: (params) => VLMWorkerBridge.shared.loadModel(params),
      unloadModel: () => VLMWorkerBridge.shared.unloadModel(),
    })
  })()

  return _initPromise
}

export { RunAnywhere, ModelManager, ModelCategory, VLMWorkerBridge }
