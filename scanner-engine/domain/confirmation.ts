import type { BarcodeFormat, Box, Detection } from './types'

export interface ConfirmationPolicy {
  /** A candidate not seen for this long is forgotten and must earn confirmation again. */
  windowMs: number
  /** Frames required for symbologies with strong integrity (long check-digit codes, 2D with ECC). */
  strongFrames: number
  /** Frames required for short or weakly protected symbologies. */
  weakFrames: number
  /** Agreeing scan lines in ONE frame that let a strong linear code confirm immediately. */
  fastRows: number
  /**
   * Another value only competes while it was seen this recently. A product that has just been
   * swapped for the next one must not hold the next one back.
   */
  rivalMs: number
}

export const DEFAULT_CONFIRMATION: ConfirmationPolicy = { windowMs: 1500, strongFrames: 2, weakFrames: 3, fastRows: 4, rivalMs: 400 }

/** Long checksum-protected retail codes and error-corrected 2D symbols. */
const STRONG: readonly BarcodeFormat[] = ['ean_13', 'upc_a', 'qr_code', 'data_matrix', 'pdf417', 'aztec']
/** Short codes that a scan line crossing only part of a longer symbol can imitate. */
const SHORT: readonly BarcodeFormat[] = ['ean_8', 'upc_e']
const LONG: readonly BarcodeFormat[] = ['ean_13', 'upc_a']

export interface Candidate {
  key: string
  text: string
  format: BarcodeFormat
  hits: number
  firstAt: number
  lastAt: number
  decoders: string[]
  rows: number
  box?: Box
  confirmed: boolean
}

export interface Observation {
  /** Candidates that are confirmed AND visible in this frame. */
  confirmed: Candidate[]
  /** Competing candidates when no one may be confirmed; null otherwise. */
  ambiguous: Candidate[] | null
}

export const candidateKey = (format: BarcodeFormat, text: string): string => `${format}\u0000${text}`

const centerDistance = (box: Box): number => {
  const dx = box.x + box.width / 2 - 0.5
  const dy = box.y + box.height / 2 - 0.5
  return Math.sqrt(dx * dx + dy * dy)
}

/**
 * Tells a reliable reading from an accidental one using evidence accumulated across frames.
 * It never uses the product catalogue as evidence and never emits when two readings compete
 * without a clear winner.
 */
export class TemporalConfirmer {
  private readonly policy: ConfirmationPolicy
  private candidates: Candidate[] = []

  constructor (policy: Partial<ConfirmationPolicy> = {}) {
    this.policy = { ...DEFAULT_CONFIRMATION, ...policy }
  }

  reset (): void {
    this.candidates = []
  }

  /** @param key - Candidate to forget (it must be confirmed from scratch next time). */
  forget (key: string): void {
    this.candidates = this.candidates.filter(candidate => candidate.key !== key)
  }

  /**
   * Feeds the valid detections of ONE processed frame (pass an empty list for a frame
   * without codes so stale candidates expire).
   *
   * @param detections - Structurally valid detections of the frame.
   * @param now - Frame timestamp (ms).
   */
  observe (detections: readonly Detection[], now: number): Observation {
    const seen: string[] = []
    for (let i = 0; i < detections.length; i++) {
      const detection = detections[i]
      const key = candidateKey(detection.format, detection.text)
      let candidate = this.find(key)
      if (candidate === undefined) {
        candidate = {
          key,
          text: detection.text,
          format: detection.format,
          hits: 0,
          firstAt: now,
          lastAt: now,
          decoders: [],
          rows: 0,
          confirmed: false
        }
        this.candidates.push(candidate)
      }
      if (!seen.includes(key)) {
        seen.push(key)
        candidate.hits += 1
        candidate.lastAt = now
      }
      if (!candidate.decoders.includes(detection.decoder)) { candidate.decoders.push(detection.decoder) }
      candidate.rows = Math.max(candidate.rows, detection.rows ?? 0)
      if (detection.box !== undefined) { candidate.box = detection.box }
    }
    this.candidates = this.candidates.filter(candidate => now - candidate.lastAt <= this.policy.windowMs)

    const live = this.withoutPartialReads()
    let ambiguous: Candidate[] | null = null
    for (let i = 0; i < live.length; i++) {
      const candidate = live[i]
      if (candidate.confirmed || !seen.includes(candidate.key)) { continue }
      const verdict = this.judge(candidate, live.filter(other => now - other.lastAt <= this.policy.rivalMs))
      if (verdict === 'confirm') { candidate.confirmed = true } else if (verdict === 'ambiguous') { ambiguous = live.filter(other => !other.confirmed && other.hits >= 2) }
    }
    const confirmed = this.candidates.filter(candidate => candidate.confirmed && seen.includes(candidate.key))
    return { confirmed, ambiguous: ambiguous !== null && ambiguous.length >= 2 ? ambiguous : null }
  }

  private find (key: string): Candidate | undefined {
    for (let i = 0; i < this.candidates.length; i++) {
      if (this.candidates[i].key === key) { return this.candidates[i] }
    }
    return undefined
  }

  /** A short code seen while a long retail code is in view is a partial read of it: ignored. */
  private withoutPartialReads (): Candidate[] {
    const hasLong = this.candidates.some(candidate => LONG.includes(candidate.format))
    return hasLong ? this.candidates.filter(candidate => !SHORT.includes(candidate.format)) : this.candidates
  }

  private required (candidate: Candidate, alone: boolean): number {
    const strong = STRONG.includes(candidate.format)
    let frames = strong ? this.policy.strongFrames : this.policy.weakFrames
    // Two independent decoders agreeing on the same frame is stronger than one decoder twice.
    if (candidate.decoders.length >= 2) { frames -= 1 }
    if (alone && LONG.includes(candidate.format) && candidate.rows >= this.policy.fastRows) { frames = 1 }
    return Math.max(1, frames)
  }

  private judge (candidate: Candidate, live: Candidate[]): 'confirm' | 'wait' | 'ambiguous' {
    let rival: Candidate | undefined
    for (let i = 0; i < live.length; i++) {
      const other = live[i]
      if (other.key !== candidate.key && (rival === undefined || other.hits > rival.hits)) { rival = other }
    }
    const required = this.required(candidate, rival === undefined)
    if (rival === undefined) { return candidate.hits >= required ? 'confirm' : 'wait' }

    if (candidate.box !== undefined && rival.box !== undefined) {
      // Two physical codes in view: only the one clearly nearer the centre may win.
      const own = centerDistance(candidate.box)
      const other = centerDistance(rival.box)
      if (own <= other * 0.6) { return candidate.hits >= required ? 'confirm' : 'wait' }
      if (other <= own * 0.6) { return 'wait' }
      return candidate.hits >= required ? 'ambiguous' : 'wait'
    }
    // No positions: the same symbol is being read two ways. Demand a clear majority.
    if (candidate.hits >= required + rival.hits * 2) { return 'confirm' }
    return candidate.hits >= required && rival.hits >= 2 ? 'ambiguous' : 'wait'
  }
}
