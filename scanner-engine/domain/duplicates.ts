/* eslint-disable @typescript-eslint/no-dynamic-delete -- plain records keyed by code (the ES5 target has no iterable Map) */
import type { DuplicateMode } from './types'

export interface PresenceOptions {
  /** Minimum time without seeing a code before it counts as removed from view. */
  absenceMs: number
  /** Usable frames without the code required as well (a blurry frame proves nothing). */
  absenceFrames: number
  /** A code unseen for this long is gone whatever the frames looked like. */
  maxAbsenceMs: number
}

export const DEFAULT_PRESENCE: PresenceOptions = { absenceMs: 900, absenceFrames: 3, maxAbsenceMs: 2500 }

export type Admission =
  /** New presentation: hand it to the consumer. */
  | 'emit'
  /** Same physical presentation still in view: say nothing. */
  | 'present'
  /** Refused by the mode (already counted / waiting for explicit confirmation): report once. */
  | 'duplicate'

interface Presence { lastSeenAt: number, missed: number, notified: boolean }

/**
 * Decides whether a confirmed camera reading is a NEW presentation of a product.
 *
 * Presence, not a timer: a code that stays in view is one event no matter how long it
 * stays; it only becomes a new event after it has verifiably left the view (or the user
 * re-arms it). Discrete sources (keyboard wedge, manual entry) do not go through this
 * policy: every one of their events is intentional.
 *
 * Limit, by construction: two identical units shown without the code ever leaving the
 * view cannot be told apart by a camera. That case needs `rearm()` (explicit "+1").
 */
export class PresencePolicy {
  private readonly options: PresenceOptions
  private readonly present: Record<string, Presence> = {}
  private counted: Record<string, true> = {}
  private emittedOnce = false

  constructor (private readonly mode: DuplicateMode, options: Partial<PresenceOptions> = {}) {
    this.options = { ...DEFAULT_PRESENCE, ...options }
  }

  /**
   * Must be called once per processed frame.
   * @param visible - Keys decoded in this frame (confirmed or not).
   * @param now - Frame timestamp (ms).
   * @param usable - False for frames too blurry/dark to prove a code is gone.
   * @returns Keys that just left the view.
   */
  frame (visible: readonly string[], now: number, usable: boolean): string[] {
    const gone: string[] = []
    const keys = Object.keys(this.present)
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i]
      const presence = this.present[key]
      if (visible.includes(key)) {
        presence.lastSeenAt = now
        presence.missed = 0
        continue
      }
      if (usable) { presence.missed += 1 }
      const unseen = now - presence.lastSeenAt
      if ((presence.missed >= this.options.absenceFrames && unseen >= this.options.absenceMs) || unseen >= this.options.maxAbsenceMs) {
        delete this.present[key]
        gone.push(key)
      }
    }
    return gone
  }

  /** @param key - Confirmed reading visible in the current frame. @param now - Timestamp (ms). */
  admit (key: string, now: number): Admission {
    const presence = this.present[key]
    if (presence !== undefined) {
      presence.lastSeenAt = now
      presence.missed = 0
      return 'present'
    }
    if (this.mode === 'SINGLE' && this.emittedOnce) { return 'present' }
    if ((this.mode === 'INVENTORY_COUNT' || this.mode === 'MANUAL_CONFIRMATION') && this.counted[key]) {
      this.present[key] = { lastSeenAt: now, missed: 0, notified: true }
      return 'duplicate'
    }
    this.present[key] = { lastSeenAt: now, missed: 0, notified: false }
    this.counted[key] = true
    this.emittedOnce = true
    return 'emit'
  }

  /**
   * Explicit re-activation ("one more unit"): the next sighting of the code is a new event.
   * @param key - Code to re-arm; all codes when omitted.
   */
  rearm (key?: string): void {
    const keys = key === undefined ? Object.keys(this.present) : [key]
    for (let i = 0; i < keys.length; i++) { delete this.present[keys[i]] }
    if (key === undefined) { this.counted = {} } else { delete this.counted[key] }
    this.emittedOnce = false
  }

  reset (): void {
    this.rearm()
  }
}
