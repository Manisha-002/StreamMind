import React from 'react'
import { Zap } from 'lucide-react'
import useStore from '../store/useStore'

/**
 * ResponseStream — streaming indicator for RunAnywhere AI generation
 */
const ResponseStream = () => {
  const { isStreaming, modelState, modelProgress } = useStore()

  if (!isStreaming && modelState !== 'downloading' && modelState !== 'loading') return null

  const getLabel = () => {
    if (modelState === 'downloading') return `Downloading model... ${Math.round(modelProgress * 100)}%`
    if (modelState === 'loading') return 'Loading model into memory...'
    return 'AI is thinking...'
  }

  return (
    <div
      className="flex items-center gap-2 px-4 py-2 border-b"
      style={{
        borderColor: 'rgba(99,179,237,0.2)',
        background: 'rgba(99,179,237,0.05)',
      }}
    >
      <div className="flex items-center gap-1">
        {[0, 1, 2].map(i => (
          <span
            key={i}
            className="w-1 h-1 rounded-full bg-sanctum-blue animate-bounce"
            style={{ animationDelay: `${i * 150}ms` }}
          />
        ))}
      </div>
      <Zap size={12} className="text-sanctum-blue animate-pulse" />
      <span className="text-xs text-sanctum-blue font-mono">
        {getLabel()}
      </span>
      {modelState === 'downloading' && (
        <div className="flex-1 h-1 rounded-full overflow-hidden ml-2"
          style={{ background: 'rgba(30,45,69,0.6)' }}>
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${Math.round(modelProgress * 100)}%`, background: '#63b3ed' }}
          />
        </div>
      )}
    </div>
  )
}

export default ResponseStream
