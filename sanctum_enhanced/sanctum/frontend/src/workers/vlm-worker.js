/**
 * VLM Web Worker entry point.
 * All VLM inference runs off the main thread so UI stays responsive.
 */
import { startVLMWorkerRuntime } from '@runanywhere/web-llamacpp'
startVLMWorkerRuntime()
