'use client'

import { type RefObject, useCallback, useEffect, useRef, useState } from 'react'

import type { Scanner, StillResult } from '../../application/engine'
import type {
  CameraCapabilities, Detection, RegionOfInterest, ScannerError, ScannerHint, ScannerMetrics, ScannerState, ScanReading
} from '../../domain/types'
import { type BrowserScannerOptions, createBrowserScanner, frameFromBlob } from '../../infrastructure/browser'

export interface UseScannerOptions {
  videoRef: RefObject<HTMLVideoElement | null>
  /** Opens the camera while true; closing it releases the camera. */
  enabled: boolean
  /** Engine configuration. Read when the session starts; change `sessionKey` to apply a new one. */
  config: BrowserScannerOptions
  /** Restarts the session (retry button, mode change). */
  sessionKey?: string | number
  onConfirmed: (reading: ScanReading) => void
  onDuplicate?: (reading: ScanReading) => void
  onAmbiguous?: (detections: Detection[]) => void
  onDetected?: (detection: Detection) => void
  onMetrics?: (metrics: ScannerMetrics) => void
}

export interface UseScannerResult {
  state: ScannerState
  error: ScannerError | null
  hint: ScannerHint | null
  capabilities: CameraCapabilities
  roi: RegionOfInterest
  torch: boolean
  toggleTorch: () => Promise<void>
  switchCamera: () => Promise<void>
  /** Manual entry / keyboard wedge: same validation and same `onConfirmed` channel. */
  submit: (text: string, source: 'MANUAL' | 'KEYBOARD_WEDGE') => ScanReading | null
  scanImage: (file: Blob) => Promise<StillResult>
  /** "One more unit" of the code that is still in view. */
  rearm: () => void
}

const NO_CAPABILITIES: CameraCapabilities = { torch: false, zoom: null, focusModes: [], devices: 0 }
const DEFAULT_ROI: RegionOfInterest = { x: 0.08, y: 0.3, width: 0.84, height: 0.4 }

/**
 * React binding of the scanner engine. One engine session per (enabled, sessionKey); the
 * camera is released on unmount, when disabled and while the page is hidden. Callbacks are
 * kept fresh through refs, so a parent re-render never restarts the camera.
 *
 * @param options - Video element, configuration and callbacks.
 */
export const useScanner = (options: UseScannerOptions): UseScannerResult => {
  const { videoRef, enabled, sessionKey } = options
  const callbacks = useRef(options)
  callbacks.current = options
  const scannerRef = useRef<Scanner | null>(null)

  const [state, setState] = useState<ScannerState>('idle')
  const [error, setError] = useState<ScannerError | null>(null)
  const [hint, setHint] = useState<ScannerHint | null>(null)
  const [capabilities, setCapabilities] = useState<CameraCapabilities>(NO_CAPABILITIES)
  const [roi, setRoi] = useState<RegionOfInterest>(DEFAULT_ROI)
  const [torch, setTorch] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    if (!enabled || video === null) {
      setState('idle')
      return
    }
    const scanner = createBrowserScanner(video, callbacks.current.config)
    scannerRef.current = scanner
    setRoi(scanner.roi())
    setError(null)
    setTorch(false)
    const unsubscribe = [
      scanner.on('state', (next) => {
        setState(next)
        if (next === 'scanning') {
          setError(null)
          setCapabilities(scanner.capabilities())
        }
      }),
      scanner.on('error', setError),
      scanner.on('hint', setHint),
      scanner.on('confirmed', reading => callbacks.current.onConfirmed(reading)),
      scanner.on('duplicate', reading => callbacks.current.onDuplicate?.(reading)),
      scanner.on('ambiguous', detections => callbacks.current.onAmbiguous?.(detections)),
      scanner.on('detected', detection => callbacks.current.onDetected?.(detection)),
      scanner.on('metrics', metrics => callbacks.current.onMetrics?.(metrics))
    ]
    void scanner.start()

    // A hidden page must not hold the camera (battery, privacy indicator, other apps).
    const onVisibility = (): void => {
      if (document.visibilityState === 'hidden') { void scanner.stop() } else { void scanner.start() }
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      for (let i = 0; i < unsubscribe.length; i++) { unsubscribe[i]() }
      if (scannerRef.current === scanner) { scannerRef.current = null }
      void scanner.destroy()
    }
    // videoRef is stable; configuration and callbacks are read through refs.
  }, [enabled, sessionKey])

  const toggleTorch = useCallback(async (): Promise<void> => {
    const scanner = scannerRef.current
    if (scanner === null) { return }
    const next = !torch
    if (await scanner.setTorch(next)) { setTorch(next) }
  }, [torch])

  const switchCamera = useCallback(async (): Promise<void> => {
    await scannerRef.current?.switchCamera()
    setTorch(false)
    if (scannerRef.current !== null) { setCapabilities(scannerRef.current.capabilities()) }
  }, [])

  const submit = useCallback((text: string, source: 'MANUAL' | 'KEYBOARD_WEDGE'): ScanReading | null =>
    scannerRef.current?.submit(text, source) ?? null, [])

  const scanImage = useCallback(async (file: Blob): Promise<StillResult> => {
    const scanner = scannerRef.current
    if (scanner === null) { return { status: 'none' } }
    return await scanner.scanStill(await frameFromBlob(file))
  }, [])

  const rearm = useCallback((): void => { scannerRef.current?.rearm() }, [])

  return { state, error, hint, capabilities, roi, torch, toggleTorch, switchCamera, submit, scanImage, rearm }
}
