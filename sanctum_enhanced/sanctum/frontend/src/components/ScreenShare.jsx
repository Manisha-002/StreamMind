import React, { useRef, useEffect } from 'react'
import { Monitor, MonitorOff, Camera } from 'lucide-react'
import useStore from '../store/useStore'
import useScreenShare from '../hooks/useScreenShare'

/**
 * ScreenShare — screen capture toggle with live preview
 */
const ScreenShare = () => {
  const { isScreenSharing, currentFrame } = useStore()
  const { startScreenShare, stopScreenShare } = useScreenShare()

  return (
    <div className="flex flex-col gap-3 h-full">
      {/* Preview Area */}
      <div className="relative flex-1 rounded-xl overflow-hidden"
        style={{
          background: 'rgba(10,10,15,0.8)',
          border: isScreenSharing
            ? '1px solid rgba(99,179,237,0.4)'
            : '1px solid rgba(30,45,69,0.6)',
          minHeight: 140,
        }}>

        {isScreenSharing && currentFrame ? (
          <>
            {/* Live screen preview */}
            <img
              src={currentFrame}
              alt="Screen preview"
              className="w-full h-full object-contain"
            />
            {/* Live badge */}
            <div className="absolute top-2 left-2 flex items-center gap-1.5 px-2 py-0.5 rounded-full"
              style={{ background: 'rgba(10,10,15,0.85)', border: '1px solid rgba(252,129,129,0.5)' }}>
              <div className="w-1.5 h-1.5 rounded-full bg-sanctum-red animate-pulse" />
              <span className="text-[9px] text-sanctum-red font-mono tracking-widest">LIVE</span>
            </div>
            {/* Resolution badge */}
            <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded"
              style={{ background: 'rgba(10,10,15,0.85)' }}>
              <span className="text-[9px] text-sanctum-muted font-mono">2s capture</span>
            </div>
          </>
        ) : (
          /* Empty state */
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
            <Monitor size={28} className="text-sanctum-border" strokeWidth={1} />
            <p className="text-[10px] text-sanctum-muted font-mono tracking-wider text-center px-2">
              No screen captured
            </p>
          </div>
        )}
      </div>

      {/* Toggle Button */}
      <button
        onClick={isScreenSharing ? stopScreenShare : startScreenShare}
        className="flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-mono tracking-wider transition-all duration-200 active:scale-95"
        style={isScreenSharing ? {
          background: 'rgba(252,129,129,0.1)',
          border: '1px solid rgba(252,129,129,0.3)',
          color: '#fc8181',
        } : {
          background: 'rgba(99,179,237,0.1)',
          border: '1px solid rgba(99,179,237,0.3)',
          color: '#63b3ed',
        }}>
        {isScreenSharing ? (
          <>
            <MonitorOff size={14} />
            Stop Sharing
          </>
        ) : (
          <>
            <Camera size={14} />
            Share Screen
          </>
        )}
      </button>

      {/* Info text */}
      {isScreenSharing && (
        <p className="text-[9px] text-sanctum-muted text-center font-mono tracking-wide">
          Frame captured every 2s · AI sees your screen
        </p>
      )}
    </div>
  )
}

export default ScreenShare
