import {
  type CameraCapabilities, type CameraProvider, type CameraSettings, type Frame, type FrameSource,
  type RegionOfInterest, ScannerError
} from '../../domain/types'
import { toLuma } from '../image/luma'

interface ExtendedCapabilities extends MediaTrackCapabilities {
  torch?: boolean
  zoom?: { min: number, max: number, step?: number }
  focusMode?: string[]
}

const errorName = (error: unknown): string =>
  typeof error === 'object' && error !== null && 'name' in error ? String((error as { name: unknown }).name) : ''

/** Maps a getUserMedia failure to an engine error; null means "try a looser constraint set". */
const toScannerError = (error: unknown): ScannerError | null => {
  switch (errorName(error)) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
    case 'SecurityError':
      return new ScannerError('permission_denied')
    case 'NotReadableError':
    case 'TrackStartError':
    case 'AbortError':
      return new ScannerError('camera_busy')
    case 'NotFoundError':
    case 'DevicesNotFoundError':
    case 'OverconstrainedError':
    case 'ConstraintNotSatisfiedError':
      return null
    default:
      return new ScannerError('unknown', error instanceof Error ? error.message : undefined)
  }
}

/**
 * Camera over getUserMedia with progressive constraints and feature detection.
 *
 * Capture resolution is requested at 1280×720: enough pixels per module for small retail
 * codes at arm's length without the cost of 1080p. The engine then processes a cropped,
 * downscaled copy, so capture and processing resolutions are independent.
 * Focus, zoom and torch are applied only when the track reports them.
 *
 * @param video - Element that shows the stream (must be in the document, muted, playsInline).
 */
export const createBrowserCamera = (video: HTMLVideoElement): CameraProvider => {
  let stream: MediaStream | null = null
  let devices: string[] = []
  let activeDevice: string | undefined
  const endedListeners: Array<() => void> = []

  const track = (): MediaStreamTrack | null => stream?.getVideoTracks()[0] ?? null
  const capabilitiesOf = (): ExtendedCapabilities => {
    const current = track()
    return current !== null && typeof current.getCapabilities === 'function' ? current.getCapabilities() as ExtendedCapabilities : {}
  }

  const continuousFocus: MediaTrackConstraintSet & { focusMode?: string } = { focusMode: 'continuous' }

  const close = (): void => {
    if (stream !== null) {
      const tracks = stream.getTracks()
      for (let i = 0; i < tracks.length; i++) {
        tracks[i].onended = null
        tracks[i].stop()
      }
      stream = null
    }
    if (video.srcObject !== null) { video.srcObject = null }
  }

  const settings = (): CameraSettings => {
    const current = track()?.getSettings() ?? {}
    return { width: current.width ?? video.videoWidth, height: current.height ?? video.videoHeight, facingMode: current.facingMode, deviceId: current.deviceId }
  }

  const open = async (preferred?: { deviceId?: string }): Promise<CameraSettings> => {
    if (typeof navigator === 'undefined' || typeof navigator.mediaDevices?.getUserMedia !== 'function') {
      throw new ScannerError(typeof window !== 'undefined' && !window.isSecureContext ? 'insecure_context' : 'unsupported')
    }
    close()
    const size = { width: { ideal: 1280 }, height: { ideal: 720 } }
    const attempts: MediaTrackConstraints[] = []
    if (preferred?.deviceId !== undefined) { attempts.push({ deviceId: { exact: preferred.deviceId }, ...size }) }
    attempts.push({ facingMode: { ideal: 'environment' }, ...size }, { facingMode: { ideal: 'environment' } }, {})

    let failure: ScannerError | null = null
    for (let i = 0; i < attempts.length && stream === null; i++) {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: attempts[i] })
      } catch (error) {
        failure = toScannerError(error)
        if (failure !== null) { throw failure }
      }
    }
    if (stream === null) { throw new ScannerError('no_camera') }

    const current = track()
    if (current !== null) {
      current.onended = () => { for (let i = 0; i < endedListeners.length; i++) { endedListeners[i]() } }
      // Continuous autofocus when the hardware offers it; fixed-focus cameras simply skip this.
      if ((capabilitiesOf().focusMode ?? []).includes('continuous')) {
        current.applyConstraints({ advanced: [continuousFocus] }).catch(() => undefined)
      }
      activeDevice = current.getSettings().deviceId
    }
    video.srcObject = stream
    video.muted = true
    video.playsInline = true
    try {
      await video.play()
    } catch (error) {
      // A play() interrupted by a newer load is not a camera failure.
      if (errorName(error) !== 'AbortError') { throw new ScannerError('unknown', error instanceof Error ? error.message : undefined) }
    }
    try {
      const all = await navigator.mediaDevices.enumerateDevices()
      devices = all.filter(device => device.kind === 'videoinput' && device.deviceId !== '').map(device => device.deviceId)
    } catch {
      devices = []
    }
    return settings()
  }

  const apply = async (constraint: Record<string, unknown>): Promise<boolean> => {
    const current = track()
    if (current === null) { return false }
    try {
      await current.applyConstraints({ advanced: [constraint as MediaTrackConstraintSet] })
      return true
    } catch {
      return false
    }
  }

  return {
    open,
    close,
    onEnded: (listener) => {
      endedListeners.push(listener)
      return () => {
        const index = endedListeners.indexOf(listener)
        if (index !== -1) { endedListeners.splice(index, 1) }
      }
    },
    capabilities: (): CameraCapabilities => {
      const capabilities = capabilitiesOf()
      const zoom = capabilities.zoom
      return {
        torch: capabilities.torch === true,
        zoom: zoom !== undefined && zoom.max > zoom.min ? { min: zoom.min, max: zoom.max, step: zoom.step ?? 0.1 } : null,
        focusModes: capabilities.focusMode ?? [],
        devices: devices.length
      }
    },
    setTorch: on => (capabilitiesOf().torch === true ? apply({ torch: on }) : Promise.resolve(false)),
    setZoom: (value) => {
      const zoom = capabilitiesOf().zoom
      if (zoom === undefined) { return Promise.resolve(false) }
      return apply({ zoom: Math.min(zoom.max, Math.max(zoom.min, value)) })
    },
    switchCamera: () => {
      if (devices.length < 2) { return Promise.resolve(settings()) }
      const index = activeDevice === undefined ? -1 : devices.indexOf(activeDevice)
      return open({ deviceId: devices[(index + 1) % devices.length] })
    }
  }
}

/**
 * Part of the video that is actually on screen (the element uses `object-fit: cover`), in
 * video pixels. The region the UI draws and the region the engine reads are both expressed
 * as fractions of THIS rectangle, so they always coincide.
 *
 * @param videoWidth - Intrinsic video width.
 * @param videoHeight - Intrinsic video height.
 * @param boxWidth - Rendered element width (0 when not laid out).
 * @param boxHeight - Rendered element height.
 */
export const visibleVideoRect = (
  videoWidth: number, videoHeight: number, boxWidth: number, boxHeight: number
): { x: number, y: number, width: number, height: number } => {
  if (boxWidth <= 0 || boxHeight <= 0) { return { x: 0, y: 0, width: videoWidth, height: videoHeight } }
  const scale = Math.max(boxWidth / videoWidth, boxHeight / videoHeight)
  const width = Math.min(videoWidth, boxWidth / scale)
  const height = Math.min(videoHeight, boxHeight / scale)
  return { x: (videoWidth - width) / 2, y: (videoHeight - height) / 2, width, height }
}

/**
 * Frames from a playing <video>. Pull-based: the engine asks for the next frame only when it
 * has finished the previous one, so nothing queues up and the newest frame is always used.
 * One canvas and one luminance buffer are reused for the whole session.
 *
 * @param video - Playing video element.
 */
export const createVideoFrameSource = (video: HTMLVideoElement): FrameSource => {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d', { willReadFrequently: true })
  let buffer = new Uint8Array(0)
  let sequence = 0
  let lastTime = -1

  return {
    grab: (roi: RegionOfInterest, maxSide: number): Frame | null => {
      if (context === null || video.readyState < 2 || video.videoWidth === 0 || video.currentTime === lastTime) { return null }
      const visible = visibleVideoRect(video.videoWidth, video.videoHeight, video.clientWidth, video.clientHeight)
      const sx = visible.x + roi.x * visible.width
      const sy = visible.y + roi.y * visible.height
      const sw = roi.width * visible.width
      const sh = roi.height * visible.height
      const scale = Math.min(1, maxSide / Math.max(sw, sh))
      const width = Math.max(1, Math.round(sw * scale))
      const height = Math.max(1, Math.round(sh * scale))
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height }
      context.drawImage(video, sx, sy, sw, sh, 0, 0, width, height)
      const rgba = context.getImageData(0, 0, width, height)
      if (buffer.length < width * height) { buffer = new Uint8Array(width * height) }
      lastTime = video.currentTime
      return { luma: toLuma(rgba, buffer), rgba, drawable: canvas, sequence: ++sequence, capturedAt: Date.now() }
    },
    onFrame: (listener: () => void) => {
      // Not every engine has it (older Safari/Firefox): fall back to a timer near the frame rate.
      if (typeof video.requestVideoFrameCallback === 'function') {
        const handle = video.requestVideoFrameCallback(() => listener())
        return () => { if (typeof video.cancelVideoFrameCallback === 'function') { video.cancelVideoFrameCallback(handle) } }
      }
      const timer = setTimeout(listener, 33)
      return () => clearTimeout(timer)
    }
  }
}
