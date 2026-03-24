import { useRef, useCallback } from 'react'
import useStore from '../store/useStore'

/**
 * useScreenShare — manages screen capture and frame extraction
 * Captures a frame every 2 seconds and stores Base64 JPEG in Zustand
 */
const useScreenShare = () => {
  const { setCurrentFrame, setIsScreenSharing, setScreenStream, screenStream } = useStore()
  const captureInterval = useRef(null)
  const videoRef = useRef(null)
  const canvasRef = useRef(document.createElement('canvas'))

  /**
   * Start screen sharing — uses getDisplayMedia() browser API
   */
  const startScreenShare = useCallback(async () => {
    try {
      console.log('[ScreenShare] Requesting display media...')

      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          frameRate: 5,
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      })

      // Create hidden video element to render stream into
      const video = document.createElement('video')
      video.srcObject = stream
      video.autoplay = true
      video.muted = true
      videoRef.current = video

      await new Promise((resolve) => {
        video.onloadedmetadata = () => {
          video.play()
          resolve()
        }
      })

      setScreenStream(stream)
      setIsScreenSharing(true)
      console.log('[ScreenShare] Started. Video dimensions:', video.videoWidth, 'x', video.videoHeight)

      // Start capturing frames every 2 seconds
      captureInterval.current = setInterval(() => captureFrame(video), 2000)
      captureFrame(video) // Capture immediately

      // Handle user stopping screen share via browser UI
      stream.getVideoTracks()[0].addEventListener('ended', () => {
        console.log('[ScreenShare] User stopped sharing via browser')
        stopScreenShare()
      })

    } catch (err) {
      if (err.name === 'NotAllowedError') {
        console.error('[ScreenShare] Permission denied by user')
        alert('Screen sharing permission denied. Please allow screen access to use this feature.')
      } else {
        console.error('[ScreenShare] Error:', err)
        alert('Failed to start screen sharing: ' + err.message)
      }
    }
  }, [setCurrentFrame, setIsScreenSharing, setScreenStream])

  /**
   * Capture a frame from video and convert to Base64 JPEG
   */
  const captureFrame = useCallback((video) => {
    if (!video || !video.videoWidth) return

    const canvas = canvasRef.current
    // Scale down to reduce data size while keeping aspect ratio
    const scale = Math.min(1280 / video.videoWidth, 720 / video.videoHeight)
    canvas.width = video.videoWidth * scale
    canvas.height = video.videoHeight * scale

    const ctx = canvas.getContext('2d')
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

    // JPEG at 60% quality — good balance of quality vs performance
    const frame = canvas.toDataURL('image/jpeg', 0.6)
    setCurrentFrame(frame)
    console.log('[ScreenShare] Frame captured, size:', Math.round(frame.length / 1024), 'KB')
  }, [setCurrentFrame])

  /**
   * Stop screen sharing and cleanup
   */
  const stopScreenShare = useCallback(() => {
    console.log('[ScreenShare] Stopping...')

    // Clear capture interval
    if (captureInterval.current) {
      clearInterval(captureInterval.current)
      captureInterval.current = null
    }

    // Stop all media tracks
    if (screenStream) {
      screenStream.getTracks().forEach(track => track.stop())
    }

    // Cleanup video element
    if (videoRef.current) {
      videoRef.current.srcObject = null
      videoRef.current = null
    }

    setIsScreenSharing(false)
    setScreenStream(null)
    setCurrentFrame(null)
    console.log('[ScreenShare] Stopped.')
  }, [screenStream, setIsScreenSharing, setScreenStream, setCurrentFrame])

  return { startScreenShare, stopScreenShare }
}

export default useScreenShare
