/**
 * Scanner engine — domain contracts. No React, DOM or decoder library is imported here.
 */

export type BarcodeFormat =
  | 'ean_13' | 'ean_8' | 'upc_a' | 'upc_e' | 'code_128' | 'qr_code'
  | 'code_39' | 'code_93' | 'itf' | 'codabar' | 'databar' | 'data_matrix' | 'pdf417' | 'aztec'

/** Where a reading came from. Camera readings are frame-based; the rest are discrete events. */
export type ScanSource = 'CAMERA' | 'KEYBOARD_WEDGE' | 'MANUAL' | 'IMAGE' | 'NATIVE'

/** 8-bit luminance plane, row-major. */
export interface LumaFrame {
  data: Uint8Array | Uint8ClampedArray
  width: number
  height: number
}

/** RGBA pixels as returned by a 2D canvas (structurally compatible with ImageData). */
export interface RgbaFrame {
  data: Uint8ClampedArray
  width: number
  height: number
}

export interface Frame {
  luma: LumaFrame
  /** Present when the source can provide it without an extra copy (WASM decoders need it). */
  rgba?: RgbaFrame
  /** Drawable handed to native detectors (canvas / ImageBitmap). */
  drawable?: unknown
  sequence: number
  capturedAt: number
}

export interface Box { x: number, y: number, width: number, height: number }

/** How much work a decoder may spend on a frame. 0 = fast path, 2 = everything it has. */
export type DecodeEffort = 0 | 1 | 2

/** Raw output of a decoder for one frame. Not yet validated nor confirmed. */
export interface Detection {
  text: string
  format: BarcodeFormat
  decoder: string
  /** Position inside the frame (normalised 0–1) when the decoder knows it. */
  box?: Box
  /** Independent scan lines that agreed on this text within the frame (own decoder). */
  rows?: number
}

export interface BarcodeDecoder {
  readonly id: string
  /** Relative cost: `high` decoders are only used when cheaper ones cannot cover the request. */
  readonly cost: 'low' | 'high'
  /** Formats this decoder can read in the current environment (resolved once). */
  supportedFormats: () => Promise<readonly BarcodeFormat[]>
  decode: (frame: Frame, formats: readonly BarcodeFormat[], effort: DecodeEffort) => Promise<Detection[]> | Detection[]
  dispose?: () => void
}

export type ValidationFailure =
  | 'empty' | 'too_long' | 'control_characters' | 'not_numeric' | 'wrong_length' | 'checksum' | 'format_not_allowed'

export interface ValidationResult {
  valid: boolean
  /** Value handed to consumers: the decoded string, never a number, leading zeros kept. */
  value: string
  failure?: ValidationFailure
}

export interface ReadingEvidence {
  /** Frames in which this exact value+format was decoded before confirming. */
  frames: number
  /** Distinct decoders that produced it. */
  decoders: string[]
  /** Best per-frame scan-line agreement. */
  rows: number
  /** Milliseconds between the first sighting and the confirmation. */
  elapsedMs: number
}

/** A validated and confirmed reading: the only thing consumers should act on. */
export interface ScanReading {
  raw: string
  value: string
  format: BarcodeFormat
  decoder: string
  source: ScanSource
  at: number
  box?: Box
  evidence: ReadingEvidence
  sessionId: string
}

export type DuplicateMode = 'SINGLE' | 'CONTINUOUS' | 'MANUAL_CONFIRMATION' | 'INVENTORY_COUNT'

export type PerformanceTier = 'LOW' | 'BALANCED' | 'HIGH'

export type ScannerHint =
  | 'low_light' | 'too_bright' | 'hold_steady' | 'low_contrast' | 'multiple_codes' | 'move_closer'

export type ScannerState = 'idle' | 'starting' | 'scanning' | 'paused' | 'stopped' | 'error' | 'destroyed'

export type ScannerErrorCode =
  | 'insecure_context' | 'unsupported' | 'permission_denied' | 'no_camera' | 'camera_busy'
  | 'camera_constraints' | 'camera_lost' | 'decoder_unavailable' | 'unknown'

export class ScannerError extends Error {
  readonly code: ScannerErrorCode

  constructor (code: ScannerErrorCode, message?: string) {
    super(message ?? code)
    // Keeps `instanceof` working when the class is compiled down to ES5.
    Object.setPrototypeOf(this, ScannerError.prototype)
    this.name = 'ScannerError'
    this.code = code
  }
}

export interface ScannerMetrics {
  tier: PerformanceTier
  /** Decode attempts per second over the last window. */
  attemptsPerSecond: number
  averageDecodeMs: number
  framesSkipped: number
  processingWidth: number
  processingHeight: number
  effort: DecodeEffort
  decoders: string[]
}

export interface CameraCapabilities {
  torch: boolean
  zoom: { min: number, max: number, step: number } | null
  focusModes: string[]
  devices: number
}

export interface CameraSettings {
  width: number
  height: number
  facingMode?: string
  deviceId?: string
}

/** Camera port: the engine never touches getUserMedia directly. */
export interface CameraProvider {
  open: (preferred?: { deviceId?: string }) => Promise<CameraSettings>
  close: () => void
  /** Resolves when the camera stream ended on its own (unplugged, revoked permission). */
  onEnded: (listener: () => void) => () => void
  capabilities: () => CameraCapabilities
  setTorch: (on: boolean) => Promise<boolean>
  setZoom: (value: number) => Promise<boolean>
  switchCamera: () => Promise<CameraSettings>
}

/** Region of the source to process, as fractions of the visible video. */
export interface RegionOfInterest { x: number, y: number, width: number, height: number }

/** Frame port: camera, still image or a scripted list of frames in tests. */
export interface FrameSource {
  /** Latest frame cropped to `roi` and scaled so its longest side is at most `maxSide`. Null when no new frame exists. */
  grab: (roi: RegionOfInterest, maxSide: number) => Frame | null
  /** Asks the source to call back when a new frame is available; returns a cancel function. */
  onFrame: (listener: () => void) => () => void
}

export interface ScannerEvents {
  state: ScannerState
  /** A decoder produced a structurally valid code (not confirmed yet). */
  detected: Detection
  /** A reading passed validation, temporal confirmation and the duplicate policy. */
  confirmed: ScanReading
  /** A confirmed reading suppressed by the duplicate policy. */
  duplicate: ScanReading
  /** Competing readings: nothing is emitted until one clearly wins. */
  ambiguous: Detection[]
  /** A decoded value failed validation. */
  rejected: { detection: Detection, failure: ValidationFailure }
  hint: ScannerHint | null
  error: ScannerError
  metrics: ScannerMetrics
}
