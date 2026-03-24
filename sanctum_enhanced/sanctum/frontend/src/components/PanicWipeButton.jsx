import React, { useState, useCallback, useEffect } from 'react'
import { ShieldOff, AlertTriangle } from 'lucide-react'
import useStore from '../store/useStore'

/**
 * PanicWipeButton — hold 2s to wipe ALL local data instantly.
 * Also triggers on rapid shake gesture (mobile).
 */
const PanicWipeButton = () => {
  const { panicWipe } = useStore()
  const [holding, setHolding] = useState(false)
  const [progress, setProgress] = useState(0)
  const [wiped, setWiped] = useState(false)
  const holdRef = React.useRef(null)
  const progressRef = React.useRef(null)

  const triggerWipe = useCallback(() => {
    panicWipe()
    setWiped(true)
    setHolding(false)
    setProgress(0)
    setTimeout(() => setWiped(false), 2000)
  }, [panicWipe])

  const startHold = useCallback(() => {
    setHolding(true)
    setProgress(0)
    const start = Date.now()
    const DURATION = 2000
    progressRef.current = setInterval(() => {
      const elapsed = Date.now() - start
      const p = Math.min(elapsed / DURATION, 1)
      setProgress(p)
      if (p >= 1) {
        clearInterval(progressRef.current)
        triggerWipe()
      }
    }, 30)
  }, [triggerWipe])

  const cancelHold = useCallback(() => {
    clearInterval(progressRef.current)
    setHolding(false)
    setProgress(0)
  }, [])

  // Shake detection
  useEffect(() => {
    if (!window.DeviceMotionEvent) return
    let lastX = null, lastY = null, lastZ = null
    let shakeCount = 0
    let shakeTimer = null

    const handleMotion = (e) => {
      const acc = e.acceleration || e.accelerationIncludingGravity
      if (!acc) return
      const { x, y, z } = acc
      if (lastX === null) { lastX = x; lastY = y; lastZ = z; return }
      const delta = Math.abs(x - lastX) + Math.abs(y - lastY) + Math.abs(z - lastZ)
      if (delta > 30) {
        shakeCount++
        clearTimeout(shakeTimer)
        shakeTimer = setTimeout(() => { shakeCount = 0 }, 1000)
        if (shakeCount >= 3) {
          shakeCount = 0
          triggerWipe()
        }
      }
      lastX = x; lastY = y; lastZ = z
    }

    window.addEventListener('devicemotion', handleMotion)
    return () => window.removeEventListener('devicemotion', handleMotion)
  }, [triggerWipe])

  const circumference = 2 * Math.PI * 14

  return (
    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
      <button
        onMouseDown={startHold}
        onMouseUp={cancelHold}
        onMouseLeave={cancelHold}
        onTouchStart={startHold}
        onTouchEnd={cancelHold}
        title="Hold 2s to wipe all data | Shake phone to wipe"
        style={{
          position: 'relative', width: 36, height: 36, borderRadius: '50%',
          background: wiped ? 'rgba(104,211,145,0.15)' : holding ? 'rgba(252,129,129,0.2)' : 'rgba(30,45,69,0.4)',
          border: `1px solid ${wiped ? 'rgba(104,211,145,0.5)' : holding ? 'rgba(252,129,129,0.6)' : 'rgba(30,45,69,0.8)'}`,
          cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'background 0.1s, border-color 0.1s',
          boxShadow: holding ? '0 0 16px rgba(252,129,129,0.3)' : 'none',
          userSelect: 'none', WebkitUserSelect: 'none',
        }}>

        {/* SVG progress ring */}
        {holding && (
          <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', transform: 'rotate(-90deg)' }} viewBox="0 0 36 36">
            <circle cx="18" cy="18" r="14" fill="none" stroke="rgba(252,129,129,0.8)"
              strokeWidth="2" strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - progress)}
              style={{ transition: 'stroke-dashoffset 0.03s linear' }} />
          </svg>
        )}

        {wiped
          ? <ShieldOff size={13} color="#68d391" />
          : <AlertTriangle size={13} color={holding ? '#fc8181' : '#8892a4'} />
        }
      </button>
    </div>
  )
}

export default PanicWipeButton
