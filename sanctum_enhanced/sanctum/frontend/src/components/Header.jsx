import React from 'react'
import { Shield, Wifi, WifiOff, Cpu, Download } from 'lucide-react'
import useStore from '../store/useStore'
import PanicWipeButton from './PanicWipeButton'
import PrivacyScore from './PrivacyScore'

const Header = () => {
  const { isOllamaConnected, modelState, modelProgress, isScreenSharing } = useStore()

  const modelLabel = isScreenSharing ? 'LFM2-VL (Vision)' : 'LFM2-350M (Chat)'

  const getStatusLabel = () => {
    switch (modelState) {
      case 'downloading': return `Downloading ${Math.round(modelProgress * 100)}%`
      case 'loading':     return 'Loading model...'
      case 'ready':       return modelLabel
      default:            return 'On-Device AI'
    }
  }

  return (
    <header className="relative flex items-center justify-between px-4 py-2 border-b border-sanctum-border/50"
      style={{ background:'linear-gradient(180deg,rgba(17,22,32,0.98) 0%,rgba(10,10,15,0.95) 100%)' }}>

      <div className="absolute top-0 left-0 right-0 h-px"
        style={{ background:'linear-gradient(90deg,transparent,#63b3ed55,#63b3ed,#63b3ed55,transparent)' }} />

      {/* Logo */}
      <div className="flex items-center gap-3">
        <div className="relative">
          <Shield size={26} className="text-sanctum-blue" strokeWidth={1.5} />
          <div className="absolute inset-0 animate-pulse-slow"
            style={{ filter:'blur(8px)', background:'#63b3ed33', borderRadius:'50%' }} />
        </div>
        <div>
          <h1 className="font-display text-lg font-black tracking-widest text-sanctum-text"
            style={{ letterSpacing:'0.35em', textShadow:'0 0 20px rgba(99,179,237,0.4)' }}>
            SANCTUM
          </h1>
          <p className="text-[8px] text-sanctum-muted tracking-[0.2em] uppercase">
            On-Device AI · RunAnywhere · 100% Private
          </p>
        </div>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-3">

        {/* Privacy score widget */}
        <PrivacyScore />

        {/* Model state pill */}
        {isOllamaConnected && (
          <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full"
            style={{ background:'rgba(99,179,237,0.08)', border:'1px solid rgba(99,179,237,0.2)' }}>
            {modelState === 'downloading'
              ? <Download size={10} className="text-sanctum-blue animate-pulse" />
              : <Cpu size={10} className="text-sanctum-blue" />}
            <span className="text-sanctum-blue font-mono tracking-wider text-[9px]">
              {getStatusLabel()}
            </span>
          </div>
        )}

        {/* Connection dot */}
        <div className="flex items-center gap-2">
          {isOllamaConnected ? (
            <>
              <div className="relative">
                <div className="w-2 h-2 rounded-full bg-sanctum-green" />
                <div className="absolute inset-0 w-2 h-2 rounded-full bg-sanctum-green animate-ping opacity-60" />
              </div>
              <div className="hidden sm:flex items-center gap-1.5">
                <Wifi size={12} className="text-sanctum-green" />
                <span className="text-[10px] text-sanctum-green font-mono">READY</span>
              </div>
            </>
          ) : (
            <>
              <div className="w-2 h-2 rounded-full bg-sanctum-red animate-pulse" />
              <div className="hidden sm:flex items-center gap-1.5">
                <WifiOff size={12} className="text-sanctum-red" />
                <span className="text-[10px] text-sanctum-red font-mono">LOADING</span>
              </div>
            </>
          )}
        </div>

        {/* Panic wipe */}
        <PanicWipeButton />
      </div>
    </header>
  )
}

export default Header
