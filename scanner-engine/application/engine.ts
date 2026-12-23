import { candidateKey, type ConfirmationPolicy, TemporalConfirmer } from '../domain/confirmation'
import { type PresenceOptions, PresencePolicy } from '../domain/duplicates'
import { SCAN_PROFILES, type ScanProfileName } from '../domain/profiles'
import {
  type BarcodeDecoder, type BarcodeFormat, type Box, type CameraCapabilities, type CameraProvider, type DecodeEffort,
  type Detection, type DuplicateMode, type Frame, type FrameSource, type PerformanceTier, type RegionOfInterest,
  ScannerError, type ScannerEvents, type ScannerHint, type ScannerMetrics, type ScannerState, type ScanReading,
  type ScanSource
} from '../domain/types'
import { DEFAULT_LIMITS, inferFormat, validateCode, type ValidationLimits } from '../domain/validation'
import { type FrameQuality, measureQuality, sceneSignature, signatureDistance } from '../infrastructure/image/luma'

export interface ScannerConfiguration {
  /** Preset of formats, duplicate mode and region. Explicit fields below override it. */
  profile?: ScanProfileName
  formats?: readonly BarcodeFormat[]
  duplicates?: DuplicateMode
  roi?: RegionOfInterest
  /** AUTO (default) measures decode time and moves between tiers. */
  tier?: PerformanceTier | 'AUTO'
  confirmation?: Partial<ConfirmationPolicy>
  presence?: Partial<PresenceOptions>
  limits?: ValidationLimits
  /** Emits `metrics` about once per second. Off by default. */
  diagnostics?: boolean
  /**
   * Also try the heavy decoder on formats the light ones already cover, after sustained
   * misses. Off by default: on the evaluation set it did not read linear codes the own
   * decoder missed often enough to justify downloading it.
   */
  heavyRecovery?: boolean
  sessionId?: string
}

export interface ScannerDependencies {
  frames: FrameSource
  decoders: readonly BarcodeDecoder[]
  /** Optional: a still image or a scripted frame list needs no camera. */
  camera?: CameraProvider
  now?: () => number
  /** Hardware hints used only to pick the starting tier in AUTO. */
  hardware?: { cores?: number, memoryGb?: number }
}

export type StillResult =
  | { status: 'confirmed', reading: ScanReading }
  | { status: 'ambiguous', detections: Detection[] }
  | { status: 'none' }

type Listener<K extends keyof ScannerEvents> = (payload: ScannerEvents[K]) => void

export interface Scanner {
  start: () => Promise<void>
  /** Stops scanning and releases the camera. Safe to call any number of times. */
  stop: () => Promise<void>
  /** Keeps the camera open but stops decoding. */
  pause: () => void
  resume: () => void
  /** Final: releases everything and drops all listeners. */
  destroy: () => Promise<void>
  /** Subscribes to an event; the returned function unsubscribes. */
  on: <K extends keyof ScannerEvents>(event: K, listener: Listener<K>) => () => void
  state: () => ScannerState
  /** Region currently drawn/processed, as fractions of the visible video. */
  roi: () => RegionOfInterest
  formats: () => readonly BarcodeFormat[]
  /** A code from a discrete source (keyboard wedge, manual entry). Validated, never deduplicated. */
  submit: (text: string, source: Exclude<ScanSource, 'CAMERA'>) => ScanReading | null
  /** Decodes one still frame (uploaded photo) with full effort. */
  scanStill: (frame: Frame) => Promise<StillResult>
  /** Explicit "one more unit": the code in view counts as a new presentation. */
  rearm: (reading?: Pick<ScanReading, 'format' | 'value'>) => void
  capabilities: () => CameraCapabilities
  setTorch: (on: boolean) => Promise<boolean>
  setZoom: (value: number) => Promise<boolean>
  switchCamera: () => Promise<void>
}

/** Decode attempts are spaced at least this far apart per tier (ms): 5, 8 and 12.5 per second. */
const TIER_INTERVAL: Record<PerformanceTier, number> = { LOW: 200, BALANCED: 125, HIGH: 80 }
/** Longest side of the processed image per tier. */
const TIER_SIDE: Record<PerformanceTier, number> = { LOW: 480, BALANCED: 640, HIGH: 800 }
const FULL_VIEW: RegionOfInterest = { x: 0, y: 0, width: 1, height: 1 }
const LINEAR_DISCRETE: readonly BarcodeFormat[] = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf']
const NO_CAPABILITIES: CameraCapabilities = { torch: false, zoom: null, focusModes: [], devices: 0 }
/** Time an asynchronous decoder may take before its answer is considered stale (ms). */
const DECODE_BUDGET_MS = { low: 150, high: 2500 }
/** Consecutive misses of the budget that retire a light decoder. */
const SLOW_STRIKES = 3
/** Mean block difference (0–255) above which the scene is considered changed. */
const SCENE_CHANGE = 14
/** A hint is shown only after this many consecutive frames agree on it. */
const HINT_PERSISTENCE = 6

const hintFor = (quality: FrameQuality): ScannerHint | null => {
  if (quality.brightness < 45) { return 'low_light' }
  if (quality.saturated > 0.35) { return 'too_bright' }
  if (quality.contrast < 40) { return 'low_contrast' }
  if (quality.sharpness < 12) { return 'hold_steady' }
  return null
}

/**
 * Creates a scanner session. The engine owns the whole process (capture pacing, progressive
 * effort, validation, temporal confirmation, duplicate policy) and treats decoders, camera
 * and frame source as replaceable ports.
 *
 * @param configuration - What to read and how strictly.
 * @param dependencies - Ports: frames, decoders and (optionally) camera and clock.
 */
export function createScanner (configuration: ScannerConfiguration, dependencies: ScannerDependencies): Scanner {
  const profile = SCAN_PROFILES[configuration.profile !== undefined && configuration.profile !== 'CUSTOM' ? configuration.profile : 'RETAIL']
  const formats = configuration.formats ?? profile.formats
  const duplicateMode = configuration.duplicates ?? profile.duplicates
  const baseRoi = configuration.roi ?? profile.roi
  const limits = configuration.limits ?? DEFAULT_LIMITS
  const now = dependencies.now ?? (() => Date.now())
  const sessionId = configuration.sessionId ?? `scan-${now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`
  const { frames, camera } = dependencies

  const confirmer = new TemporalConfirmer(configuration.confirmation)
  const presence = new PresencePolicy(duplicateMode, configuration.presence)
  const listeners: { [K in keyof ScannerEvents]?: Array<Listener<K>> } = {}

  let state: ScannerState = 'idle'
  let generation = 0
  let starting: Promise<void> | null = null
  let busy = false
  let cancelFrame: (() => void) | null = null
  let timer: ReturnType<typeof setTimeout> | null = null
  let cancelEnded: (() => void) | null = null

  let cheap: BarcodeDecoder[] = []
  let heavy: BarcodeDecoder[] = []
  /** Formats no cheap decoder can read: the heavy decoder runs for them on every attempt. */
  let uncovered: BarcodeFormat[] = []

  let tier: PerformanceTier = configuration.tier !== undefined && configuration.tier !== 'AUTO'
    ? configuration.tier
    : ((dependencies.hardware?.cores ?? 8) <= 4 || (dependencies.hardware?.memoryGb ?? 8) <= 2 ? 'LOW' : 'BALANCED')
  const autoTier = configuration.tier === undefined || configuration.tier === 'AUTO'
  let averageDecodeMs = 0
  let lastAttemptAt = 0
  let missStreak = 0
  let effort: DecodeEffort = 0
  let hint: ScannerHint | null = null
  let hintCandidate: ScannerHint | null = null
  let hintStreak = 0
  let lastAmbiguousAt = 0
  let attempts = 0
  let skipped = 0
  let metricsAt = 0
  let lastSize = { width: 0, height: 0 }
  const health: Record<string, { inFlight: boolean, strikes: number, disabled: boolean }> = {}
  const support: Record<string, readonly BarcodeFormat[]> = {}
  const seenSignature = new Uint8Array(48)
  const currentSignature = new Uint8Array(48)
  let hasSignature = false
  const rejectedAt: Record<string, number> = {}

  const emit = <K extends keyof ScannerEvents>(event: K, payload: ScannerEvents[K]): void => {
    const registered = listeners[event]
    if (registered === undefined) { return }
    const snapshot = registered.slice()
    for (let i = 0; i < snapshot.length; i++) {
      try {
        snapshot[i](payload)
      } catch {
        // A consumer error must never stop the scanner.
      }
    }
  }

  const setState = (next: ScannerState): void => {
    if (state === next || state === 'destroyed') { return }
    state = next
    emit('state', next)
  }

  const setHint = (next: ScannerHint | null): void => {
    if (hint === next) { return }
    hint = next
    emit('hint', next)
  }

  const cancelScheduled = (): void => {
    if (cancelFrame !== null) { cancelFrame(); cancelFrame = null }
    if (timer !== null) { clearTimeout(timer); timer = null }
  }

  // Work takes at most ~40 % of the time; one slow frame can never stall the loop for long.
  const interval = (): number => Math.max(TIER_INTERVAL[tier], Math.min(600, averageDecodeMs * 2.5))

  const schedule = (): void => {
    if (state !== 'scanning' || cancelFrame !== null || timer !== null) { return }
    const current = generation
    cancelFrame = frames.onFrame(() => {
      cancelFrame = null
      if (current !== generation || state !== 'scanning') { return }
      const wait = lastAttemptAt + interval() - now()
      if (wait > 1) {
        skipped++
        timer = setTimeout(() => { timer = null; if (current === generation) { void attempt() } }, wait)
      } else {
        void attempt()
      }
    })
  }

  const toView = (box: Box | undefined, roi: RegionOfInterest): Box | undefined => box === undefined
    ? undefined
    : { x: roi.x + box.x * roi.width, y: roi.y + box.y * roi.height, width: box.width * roi.width, height: box.height * roi.height }

  /** Splits the usable decoders into light and heavy and lists the formats only a heavy one reads. */
  function coverage (): void {
    cheap = []
    heavy = []
    const covered: BarcodeFormat[] = []
    for (let i = 0; i < dependencies.decoders.length; i++) {
      const decoder = dependencies.decoders[i]
      const supported = support[decoder.id] ?? []
      const useful = formats.filter(format => supported.includes(format))
      if (useful.length === 0 || health[decoder.id]?.disabled) { continue }
      if (decoder.cost === 'low') {
        cheap.push(decoder)
        for (let f = 0; f < useful.length; f++) { if (!covered.includes(useful[f])) { covered.push(useful[f]) } }
      } else {
        heavy.push(decoder)
      }
    }
    uncovered = formats.filter(format => !covered.includes(format))
  }

  /**
   * One decoder, one frame. Asynchronous decoders (platform detector, WASM) get a time budget:
   * a late answer is dropped because its frame is stale, the decoder is not called again while
   * it is still busy, and a light decoder that keeps missing its budget is retired for the
   * session (the others take over its formats).
   */
  const runDecoder = (decoder: BarcodeDecoder, frame: Frame, wanted: readonly BarcodeFormat[], level: DecodeEffort, patient: boolean): Promise<Detection[]> | Detection[] => {
    const state = health[decoder.id] ?? (health[decoder.id] = { inFlight: false, strikes: 0, disabled: false })
    if (state.disabled) { return [] }
    const retire = (): void => {
      state.strikes++
      if (decoder.cost === 'low' && state.strikes >= SLOW_STRIKES) {
        state.disabled = true
        coverage()
      }
    }
    // Still busy with an older frame: that is a miss of the budget too.
    if (state.inFlight) { retire(); return [] }
    let outcome: Promise<Detection[]> | Detection[]
    try {
      outcome = decoder.decode(frame, wanted, level)
    } catch {
      return []
    }
    if (Array.isArray(outcome)) { return outcome }
    const pending = outcome
    if (patient) { return pending.catch(() => []) }
    state.inFlight = true
    return new Promise<Detection[]>((resolve) => {
      let settled = false
      const budget = setTimeout(() => {
        if (settled) { return }
        settled = true
        retire()
        resolve([])
      }, DECODE_BUDGET_MS[decoder.cost])
      const finish = (found: Detection[], ok: boolean): void => {
        state.inFlight = false
        if (settled) { return }
        settled = true
        clearTimeout(budget)
        if (ok) { state.strikes = 0 }
        resolve(found)
      }
      pending.then(found => { finish(found, true) }, () => { finish([], false) })
    })
  }

  /** Decoders run cheapest first and the first one that reads the frame settles it. */
  const decodeWith = async (decoders: BarcodeDecoder[], frame: Frame, wanted: readonly BarcodeFormat[], level: DecodeEffort, patient = false): Promise<Detection[]> => {
    for (let i = 0; i < decoders.length; i++) {
      const found = await runDecoder(decoders[i], frame, wanted, level, patient)
      if (found.length > 0) { return found }
    }
    return []
  }

  /**
   * GS1: a UPC-A is the EAN-13 with a leading zero, and decoders disagree on which of the two
   * they report. One physical code must be one reading, so it is reported as the 12-digit
   * UPC-A when that format is enabled and as the 13-digit EAN-13 otherwise.
   */
  const canonical = (detection: Detection): Detection => {
    const upca = formats.includes('upc_a')
    if (detection.format === 'ean_13' && upca && detection.text.length === 13 && detection.text[0] === '0') {
      return { ...detection, format: 'upc_a', text: detection.text.slice(1) }
    }
    if (detection.format === 'upc_a' && !upca && detection.text.length === 12 && formats.includes('ean_13')) {
      return { ...detection, format: 'ean_13', text: `0${detection.text}` }
    }
    return detection
  }

  const reading = (detection: Detection, source: ScanSource, frames: number, decoders: string[], elapsedMs: number, value: string): ScanReading => ({
    raw: detection.text,
    value,
    format: detection.format,
    decoder: detection.decoder,
    source,
    at: now(),
    box: detection.box,
    evidence: { frames, decoders, rows: detection.rows ?? 0, elapsedMs },
    sessionId
  })

  const tuneTier = (): void => {
    if (!autoTier) { return }
    if (averageDecodeMs > 45 && tier !== 'LOW') { tier = tier === 'HIGH' ? 'BALANCED' : 'LOW' } else if (averageDecodeMs > 0 && averageDecodeMs < 10 && tier !== 'HIGH') { tier = tier === 'LOW' ? 'BALANCED' : 'HIGH' }
  }

  const attempt = async (): Promise<void> => {
    if (busy || state !== 'scanning') { return }
    const current = generation
    // Progressive effort: the fast path first, wider and harder only after repeated misses.
    effort = missStreak < 4 ? 0 : missStreak < 10 ? 1 : 2
    const roi = effort === 0 ? baseRoi : FULL_VIEW
    const side = Math.round(TIER_SIDE[tier] * (effort === 0 ? 1 : 1.25))
    const frame = frames.grab(roi, side)
    if (frame === null) { schedule(); return }
    busy = true
    lastAttemptAt = now()
    const startedAt = lastAttemptAt
    try {
      lastSize = { width: frame.luma.width, height: frame.luma.height }
      const quality = measureQuality(frame.luma)
      let found = await decodeWith(cheap, frame, formats, effort)
      const needsHeavy = heavy.length > 0 && (uncovered.length > 0 || (configuration.heavyRecovery === true && effort === 2))
      if (needsHeavy && found.length === 0) {
        found = await decodeWith(heavy, frame, uncovered.length > 0 && effort < 2 ? uncovered : formats, effort)
      }
      if (current !== generation || state !== 'scanning') { return }

      const frameAt = now()
      const valid: Detection[] = []
      const visible: string[] = []
      for (let i = 0; i < found.length; i++) {
        const detection: Detection = canonical({ ...found[i], box: toView(found[i].box, roi) })
        const validation = validateCode(detection.text, detection.format, formats, limits)
        if (!validation.valid) {
          const key = candidateKey(detection.format, detection.text)
          if (validation.failure !== undefined && frameAt - (rejectedAt[key] ?? 0) > 2000) {
            rejectedAt[key] = frameAt
            emit('rejected', { detection, failure: validation.failure })
          }
          continue
        }
        valid.push(detection)
        visible.push(candidateKey(detection.format, detection.text))
        emit('detected', detection)
      }

      // Proof that a code left the view: a lit frame whose layout differs from the one it was
      // last read in. The same layout without a reading is blur or glare, not absence.
      const region = effort === 0 ? FULL_VIEW : baseRoi
      let usable = false
      if (visible.length > 0) {
        sceneSignature(frame.luma, region, seenSignature)
        hasSignature = true
      } else if (hasSignature && quality.brightness >= 25) {
        usable = signatureDistance(sceneSignature(frame.luma, region, currentSignature), seenSignature) > SCENE_CHANGE
      }
      const gone = presence.frame(visible, frameAt, usable)
      for (let i = 0; i < gone.length; i++) { confirmer.forget(gone[i]) }

      const observation = confirmer.observe(valid, frameAt)
      for (let i = 0; i < observation.confirmed.length; i++) {
        const candidate = observation.confirmed[i]
        const admission = presence.admit(candidate.key, frameAt)
        if (admission === 'present') { continue }
        const confirmed = reading(
          { text: candidate.text, format: candidate.format, decoder: candidate.decoders[0], box: candidate.box, rows: candidate.rows },
          'CAMERA', candidate.hits, candidate.decoders.slice(), frameAt - candidate.firstAt, candidate.text
        )
        emit(admission === 'emit' ? 'confirmed' : 'duplicate', confirmed)
        if (admission === 'emit' && duplicateMode === 'SINGLE') { pause() }
      }
      if (observation.ambiguous !== null && frameAt - lastAmbiguousAt > 1000) {
        lastAmbiguousAt = frameAt
        emit('ambiguous', observation.ambiguous.map(candidate => ({
          text: candidate.text, format: candidate.format, decoder: candidate.decoders[0], box: candidate.box
        })))
      }

      missStreak = valid.length > 0 ? 0 : missStreak + 1
      const suggestion: ScannerHint | null = observation.ambiguous !== null
        ? 'multiple_codes'
        : valid.length > 0 ? null : hintFor(quality)
      if (suggestion === hintCandidate) { hintStreak++ } else { hintCandidate = suggestion; hintStreak = 1 }
      if (suggestion === null || suggestion === 'multiple_codes' || hintStreak >= HINT_PERSISTENCE) { setHint(suggestion) }

      const elapsed = now() - startedAt
      averageDecodeMs = averageDecodeMs === 0 ? elapsed : averageDecodeMs * 0.8 + elapsed * 0.2
      attempts++
      tuneTier()
      if (configuration.diagnostics === true && frameAt - metricsAt >= 1000) {
        const seconds = metricsAt === 0 ? 1 : (frameAt - metricsAt) / 1000
        const metrics: ScannerMetrics = {
          tier,
          attemptsPerSecond: Math.round(attempts / seconds * 10) / 10,
          averageDecodeMs: Math.round(averageDecodeMs * 10) / 10,
          framesSkipped: skipped,
          processingWidth: lastSize.width,
          processingHeight: lastSize.height,
          effort,
          decoders: cheap.concat(heavy).map(decoder => decoder.id)
        }
        metricsAt = frameAt
        attempts = 0
        skipped = 0
        emit('metrics', metrics)
      }
    } finally {
      busy = false
      if (current === generation) { schedule() }
    }
  }

  const resolveDecoders = async (): Promise<void> => {
    for (let i = 0; i < dependencies.decoders.length; i++) {
      const decoder = dependencies.decoders[i]
      try {
        support[decoder.id] = await decoder.supportedFormats()
      } catch {
        support[decoder.id] = []
      }
    }
    coverage()
    if (cheap.length === 0 && heavy.length === 0) { throw new ScannerError('decoder_unavailable') }
  }

  const fail = (error: unknown): void => {
    const scannerError = error instanceof ScannerError ? error : new ScannerError('unknown', error instanceof Error ? error.message : undefined)
    cancelScheduled()
    camera?.close()
    setState('error')
    emit('error', scannerError)
  }

  const pause = (): void => {
    if (state !== 'scanning') { return }
    cancelScheduled()
    setState('paused')
  }

  const start = (): Promise<void> => {
    if (state === 'destroyed') { return Promise.reject(new ScannerError('unknown', 'destroyed')) }
    if (state === 'scanning' || state === 'paused') { return Promise.resolve() }
    if (starting !== null) { return starting }
    const current = ++generation
    setState('starting')
    starting = (async () => {
      try {
        await resolveDecoders()
        if (camera !== undefined) {
          await camera.open()
          if (current !== generation) { camera.close(); return }
          cancelEnded?.()
          cancelEnded = camera.onEnded(() => { if (current === generation) { fail(new ScannerError('camera_lost')) } })
        }
        if (current !== generation) { return }
        missStreak = 0
        confirmer.reset()
        setState('scanning')
        schedule()
      } catch (error) {
        if (current === generation) { fail(error) }
      } finally {
        starting = null
      }
    })()
    return starting
  }

  const stop = (): Promise<void> => {
    if (state === 'destroyed') { return Promise.resolve() }
    generation++
    cancelScheduled()
    cancelEnded?.()
    cancelEnded = null
    camera?.close()
    confirmer.reset()
    setHint(null)
    if (state !== 'idle') { setState('stopped') }
    return Promise.resolve()
  }

  const submit = (text: string, source: Exclude<ScanSource, 'CAMERA'>): ScanReading | null => {
    // Scanners append CR/LF/Tab; leading zeros and inner characters are never touched.
    const value = (typeof text === 'string' ? text : '').replace(/^[\s]+|[\s]+$/g, '')
    const format = formats.length === 1 && formats[0] === 'qr_code' ? 'qr_code' : inferFormat(value)
    const allowed = formats.concat(LINEAR_DISCRETE.filter(item => !formats.includes(item)))
    const detection: Detection = { text: value, format, decoder: source.toLowerCase() }
    const validation = validateCode(value, format, allowed, limits)
    if (!validation.valid) {
      if (validation.failure !== undefined) { emit('rejected', { detection, failure: validation.failure }) }
      return null
    }
    const result = reading(detection, source, 0, [], 0, validation.value)
    emit('confirmed', result)
    return result
  }

  const scanStill = async (frame: Frame): Promise<StillResult> => {
    if (cheap.length === 0 && heavy.length === 0) { await resolveDecoders() }
    let found = await decodeWith(cheap, frame, formats, 2, true)
    if (found.length === 0) { found = await decodeWith(heavy, frame, formats, 2, true) }
    found = found.map(canonical)
    const valid: Detection[] = []
    for (let i = 0; i < found.length; i++) {
      if (!validateCode(found[i].text, found[i].format, formats, limits).valid) { continue }
      if (!valid.some(other => other.text === found[i].text && other.format === found[i].format)) { valid.push(found[i]) }
    }
    if (valid.length === 0) { return { status: 'none' } }
    // A still image offers no second frame: two different values cannot be settled automatically.
    if (valid.length > 1) { return { status: 'ambiguous', detections: valid } }
    const result = reading(valid[0], 'IMAGE', 1, [valid[0].decoder], 0, valid[0].text)
    emit('confirmed', result)
    return { status: 'confirmed', reading: result }
  }

  return {
    start,
    stop,
    pause,
    resume: () => {
      if (state !== 'paused') { return }
      missStreak = 0
      setState('scanning')
      schedule()
    },
    destroy: async () => {
      if (state === 'destroyed') { return }
      await stop()
      for (let i = 0; i < dependencies.decoders.length; i++) { dependencies.decoders[i].dispose?.() }
      state = 'destroyed'
      const events = Object.keys(listeners) as Array<keyof ScannerEvents>
      // eslint-disable-next-line @typescript-eslint/no-dynamic-delete -- event names are a closed set
      for (let i = 0; i < events.length; i++) { delete listeners[events[i]] }
    },
    on: (event, listener) => {
      // Typed per event at the call site; stored as one list per event name.
      const store = listeners as Record<string, Array<typeof listener> | undefined>
      const registered = store[event] ?? (store[event] = [])
      registered.push(listener)
      return () => {
        const index = registered.indexOf(listener)
        if (index !== -1) { registered.splice(index, 1) }
      }
    },
    state: () => state,
    roi: () => baseRoi,
    formats: () => formats,
    submit,
    scanStill,
    rearm: (target) => {
      const key = target === undefined ? undefined : candidateKey(target.format, target.value)
      presence.rearm(key)
      if (key === undefined) { confirmer.reset() } else { confirmer.forget(key) }
    },
    capabilities: () => camera?.capabilities() ?? NO_CAPABILITIES,
    setTorch: on => camera?.setTorch(on) ?? Promise.resolve(false),
    setZoom: value => camera?.setZoom(value) ?? Promise.resolve(false),
    switchCamera: async () => {
      if (camera === undefined || state !== 'scanning') { return }
      try {
        await camera.switchCamera()
      } catch (error) {
        fail(error)
      }
    }
  }
}
