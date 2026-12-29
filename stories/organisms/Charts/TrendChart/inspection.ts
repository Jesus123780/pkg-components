import { useState, useSyncExternalStore } from 'react'

/** What the user is looking at: a point, maybe pinned, or a stretch being dragged. */
export interface TrendInspectionState {
  index: number | null
  /** The point stays after the pointer leaves. */
  pinned: boolean
  /** Inclusive stretch being selected with a drag. */
  range: { from: number, to: number } | null
  /** Reached with the keyboard or pinned: worth reading aloud (following the mouse is not). */
  announce: boolean
}

/**
 * Inspected point, kept outside React state: moving the pointer re-renders the crosshair and the
 * tooltip, never the drawing. Share one instance between charts to synchronize their crosshair.
 */
export interface TrendInspection {
  get: () => TrendInspectionState
  set: (patch: Partial<TrendInspectionState>) => void
  reset: () => void
  subscribe: (listener: () => void) => () => void
}

const IDLE: TrendInspectionState = { index: null, pinned: false, range: null, announce: false }

const sameRange = (a: TrendInspectionState['range'], b: TrendInspectionState['range']): boolean =>
  a === b || (a !== null && b !== null && a.from === b.from && a.to === b.to)

export const createTrendInspection = (): TrendInspection => {
  let state = IDLE
  const listeners = new Set<() => void>()
  const commit = (next: TrendInspectionState): void => {
    if (next.index === state.index && next.pinned === state.pinned && next.announce === state.announce && sameRange(next.range, state.range)) return
    state = next
    listeners.forEach((listener) => { listener() })
  }
  return {
    get: () => state,
    set: (patch) => { commit({ ...state, ...patch }) },
    reset: () => { commit(IDLE) },
    subscribe: (listener) => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    }
  }
}

/** Stable inspection to share between synchronized charts. */
export const useTrendInspection = (): TrendInspection => useState(createTrendInspection)[0]

export const useTrendInspectionState = (inspection: TrendInspection): TrendInspectionState =>
  useSyncExternalStore(inspection.subscribe, inspection.get, inspection.get)
