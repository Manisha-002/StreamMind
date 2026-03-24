import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'

const __dir = path.dirname(fileURLToPath(import.meta.url))

function copyWasmPlugin() {
  const llamacppWasm = path.resolve(__dir, 'node_modules/@runanywhere/web-llamacpp/wasm')
  const onnxWasm = path.resolve(__dir, 'node_modules/@runanywhere/web-onnx/wasm')
  return {
    name: 'copy-wasm',
    writeBundle(options) {
      const outDir = options.dir ?? path.resolve(__dir, 'dist')
      const assetsDir = path.join(outDir, 'assets')
      fs.mkdirSync(assetsDir, { recursive: true })
      const files = ['racommons-llamacpp.wasm','racommons-llamacpp.js','racommons-llamacpp-webgpu.wasm','racommons-llamacpp-webgpu.js']
      for (const f of files) {
        const src = path.join(llamacppWasm, f)
        if (fs.existsSync(src)) fs.copyFileSync(src, path.join(assetsDir, f))
      }
      const sherpaDir = path.join(onnxWasm, 'sherpa')
      const sherpaOut = path.join(assetsDir, 'sherpa')
      if (fs.existsSync(sherpaDir)) {
        fs.mkdirSync(sherpaOut, { recursive: true })
        for (const f of fs.readdirSync(sherpaDir))
          fs.copyFileSync(path.join(sherpaDir, f), path.join(sherpaOut, f))
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), copyWasmPlugin()],
  server: {
    port: 5173,
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'credentialless',
    },
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
      // WebSocket proxy — ws:true is the key
      '/ws': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        ws: true,
        // Suppress ECONNABORTED noise in console (it's a normal browser disconnect)
        configure: (proxy) => {
          proxy.on('error', (err, _req, _res) => {
            if (err.code !== 'ECONNABORTED' && err.code !== 'ECONNRESET') {
              console.log('[ws proxy]', err.message)
            }
          })
        },
      },
    },
  },
  assetsInclude: ['**/*.wasm'],
  worker: { format: 'es' },
  optimizeDeps: {
    exclude: ['@runanywhere/web-llamacpp', '@runanywhere/web-onnx'],
  },
})
