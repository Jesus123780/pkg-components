import {
  type AnimationEvent,
  type CSSProperties,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react'

import { emitSparkles, SPARKLE_COUNT, SPARKLE_INTERVAL, type SparkleIntensity } from './sparkles'
import styles from './styles.module.css'

export type RainbowVariant = 'selection' | 'processing' | 'success'
export type RainbowIntensity = 'subtle' | 'medium' | 'vivid'
export type RainbowPhase = 'off' | 'select' | 'process' | 'success-a' | 'success-b'

export interface RainbowBorderOptions {
  /** selection/processing: shown while true. success: a rising edge (or a new `trigger`) plays it once. false stops at once (error). */
  active: boolean
  variant?: RainbowVariant
  /** success only: each new value plays the burst once (e.g. the id of a confirmed event). */
  trigger?: string | number | null
  /** ms. Defaults: selection 1100, processing 2500 (one turn), success 1350. */
  duration?: number
  intensity?: RainbowIntensity
  /** Stroke width in px (1.5–2). */
  thickness?: number
  /** Host border-radius (any CSS length). The stroke inherits the real radius; the glow needs it to follow the curve. */
  radius?: string
  /** Host border width: the stroke is drawn over it, on the border box. */
  edge?: string
  /** success: called once when the burst ends (not when it is interrupted). */
  onComplete?: () => void
  /** Ephemeral sparkles around the outline: selection 3–5, processing occasional, success 6–10. Off by default. */
  sparkles?: boolean
  /** Particles per burst (selection/success). Default by intensity. */
  sparkleCount?: number
  /** Size and glow of the sparkles. Defaults to `intensity`. */
  sparkleIntensity?: SparkleIntensity
}

export interface RainbowBorderProps {
  /** Host node: sparkles are placed from its box. Spread it with the rest of the props. */
  ref: (node: HTMLElement | null) => void
  className: string
  style: CSSProperties
  onAnimationEnd: (event: AnimationEvent<HTMLElement>) => void
  'data-rainbow': RainbowPhase
  'data-intensity': RainbowIntensity
}

const DEFAULT_DURATION: Record<RainbowVariant, number> = { selection: 1100, processing: 2500, success: 1350 }
/** Extra time before the timer fallback ends a burst whose animationend never arrived (hidden tab, display:none). */
const END_GRACE_MS = 250

/**
 * Animated rainbow border applied to an EXISTING element: spread `props` on it (merge className
 * and style). No wrapper, no layout change: the effect lives in ::before (glow) and ::after (stroke),
 * both absolutely positioned and click-through. Animations run only on state changes, never per render.
 */
export function useRainbowBorder ({
  active,
  variant = 'selection',
  trigger,
  duration,
  intensity = 'subtle',
  thickness = 1.5,
  radius = '12px',
  edge = '1px',
  onComplete,
  sparkles = false,
  sparkleCount,
  sparkleIntensity
}: RainbowBorderOptions): { props: RainbowBorderProps, phase: RainbowPhase } {
  const ms = duration ?? DEFAULT_DURATION[variant]
  const [burst, setBurst] = useState<number | null>(null)
  const burstRef = useRef<number | null>(null)
  const runs = useRef(0)
  const lastKey = useRef<unknown>(undefined)
  const completeRef = useRef(onComplete)
  useEffect(() => { completeRef.current = onComplete }, [onComplete])

  const stopBurst = useCallback((completed: boolean) => {
    if (burstRef.current === null) return
    burstRef.current = null
    setBurst(null)
    if (completed) completeRef.current?.()
  }, [])

  useEffect(() => {
    if (variant !== 'success' || !active) {
      // Inactive (or an error) interrupts immediately; the next rising edge plays again.
      lastKey.current = undefined
      stopBurst(false)
      return
    }
    const key = trigger ?? true
    if (key === null || Object.is(key, lastKey.current)) return
    lastKey.current = key
    runs.current += 1
    burstRef.current = runs.current
    setBurst(runs.current)
  }, [variant, active, trigger, stopBurst])

  useEffect(() => {
    if (burst === null) return
    const timer = window.setTimeout(() => stopBurst(true), ms + END_GRACE_MS)
    return () => window.clearTimeout(timer)
  }, [burst, ms, stopBurst])

  const onAnimationEnd = useCallback((event: AnimationEvent<HTMLElement>) => {
    // Only the host's own stroke ends a burst (children's animations bubble here too).
    if (event.target !== event.currentTarget || !event.animationName.includes('rbRingDone')) return
    stopBurst(true)
  }, [stopBurst])

  const phase: RainbowPhase = !active && variant !== 'success'
    ? 'off'
    : variant === 'selection'
      ? 'select'
      : variant === 'processing'
        ? 'process'
        : burst === null ? 'off' : burst % 2 === 1 ? 'success-a' : 'success-b'

  // Sparkles: imperative DOM on <body>, keyed only by the phase, so React never re-renders for them.
  const hostRef = useRef<HTMLElement | null>(null)
  const ref = useCallback((node: HTMLElement | null) => { hostRef.current = node }, [])
  const cancels = useRef(new Set<() => void>())
  const cancelSparkles = useCallback(() => {
    cancels.current.forEach(cancel => { cancel() })
    cancels.current.clear()
  }, [])
  const level = sparkleIntensity ?? intensity

  useEffect(() => {
    const host = hostRef.current
    if (!sparkles || host === null || phase === 'off') return
    const track = (cancel: () => void): void => {
      cancels.current.add(cancel)
      window.setTimeout(() => cancels.current.delete(cancel), 1600)
    }
    if (phase === 'select') { track(emitSparkles(host, sparkleCount ?? SPARKLE_COUNT.selection[level], level)); return }
    if (phase === 'success-a' || phase === 'success-b') { track(emitSparkles(host, sparkleCount ?? SPARKLE_COUNT.success[level], level)); return }
    // Processing: a single discreet sparkle now and then, at an irregular pace.
    let timer = 0
    const next = (): void => {
      timer = window.setTimeout(() => { track(emitSparkles(host, 1, level, false)); next() }, SPARKLE_INTERVAL[level] * (0.6 + Math.random() * 0.8))
    }
    next()
    return () => { window.clearTimeout(timer) }
  }, [phase, sparkles, sparkleCount, level])

  // Deactivation (error, deselect) cancels every sparkle at once; so does unmounting.
  useEffect(() => { if (!active) cancelSparkles() }, [active, cancelSparkles])
  useEffect(() => cancelSparkles, [cancelSparkles])

  const style = useMemo(() => ({
    '--rb-duration': `${ms}ms`,
    '--rb-thickness': `${thickness}px`,
    '--rb-radius': radius,
    '--rb-edge': edge
  }) as CSSProperties, [ms, thickness, radius, edge])

  return {
    phase,
    props: {
      ref,
      className: styles.rainbow,
      style,
      onAnimationEnd,
      'data-rainbow': phase,
      'data-intensity': intensity
    }
  }
}
