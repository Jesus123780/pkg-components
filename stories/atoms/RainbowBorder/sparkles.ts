import styles from './styles.module.css'

export type SparkleIntensity = 'subtle' | 'medium' | 'vivid'
export type SparkleShape = 'star' | 'diamond' | 'flash' | 'dot'

export interface SparkleSpec {
  shape: SparkleShape
  /** Start point, relative to the host's top-left (px). */
  x: number
  y: number
  /** Outward travel (px). */
  dx: number
  dy: number
  size: number
  rotate: number
  color: string
  duration: number
  delay: number
}

interface Rect { width: number, height: number }

/** Same hues, same order as the border's conic gradient (0deg = top, clockwise). */
export const SPARKLE_PALETTE = ['#2f6bff', '#8b5cf6', '#d946ef', '#f472b6', '#fb7185', '#fb923c', '#facc15', '#34d399', '#22d3ee'] as const

const SIZE: Record<SparkleIntensity, [number, number]> = { subtle: [6, 12], medium: [8, 16], vivid: [10, 22] }
const GLOW: Record<SparkleIntensity, string> = { subtle: '3px', medium: '5px', vivid: '7px' }
/** Default bursts: selection 3–5, success 6–10 (by intensity). */
export const SPARKLE_COUNT: Record<'selection' | 'success', Record<SparkleIntensity, number>> = {
  selection: { subtle: 3, medium: 4, vivid: 5 },
  success: { subtle: 6, medium: 8, vivid: 10 }
}
/** Processing: one discreet sparkle every N ms (± 40%). */
export const SPARKLE_INTERVAL: Record<SparkleIntensity, number> = { subtle: 2200, medium: 1600, vivid: 1200 }
/** Corners in reading order (tl, tr, br, bl); asymmetric weights so bursts never look mirrored. */
const CORNER_WEIGHTS = [0.18, 0.34, 0.16, 0.32]
const SHAPES: SparkleShape[] = ['star', 'star', 'diamond', 'flash', 'dot']
const MAX_DELAY = 450
const MAX_DURATION = 900

const between = (random: () => number, min: number, max: number): number => min + random() * (max - min)

function pickCorner (random: () => number): number {
  let roll = random()
  for (let i = 0; i < CORNER_WEIGHTS.length; i++) {
    roll -= CORNER_WEIGHTS[i]
    if (roll <= 0) return i
  }
  return CORNER_WEIGHTS.length - 1
}

/** Color of the gradient at a point of the perimeter (angle from the center, 0deg = top). */
export function colorAt (x: number, y: number, rect: Rect): string {
  const degrees = (Math.atan2(x - rect.width / 2, rect.height / 2 - y) * 180 / Math.PI + 360) % 360
  return SPARKLE_PALETTE[Math.floor(degrees / 360 * SPARKLE_PALETTE.length) % SPARKLE_PALETTE.length]
}

/**
 * Pure plan of a burst: points on the outline near the corners (just past the curve), moving
 * 10–30px outward, staggered 0–450ms, 600–900ms each. `random` is injectable for tests.
 */
export function planSparkles (count: number, rect: Rect, intensity: SparkleIntensity, random: () => number = Math.random, delayed = true): SparkleSpec[] {
  const [minSize, maxSize] = SIZE[intensity]
  return Array.from({ length: Math.max(0, Math.round(count)) }, () => {
    const corner = pickCorner(random)
    const right = corner === 1 || corner === 2
    const bottom = corner === 2 || corner === 3
    // Along the horizontal or the vertical edge, within the first 30% from the corner.
    const alongTop = random() < 0.5
    const reach = between(random, 0.04, 0.3)
    const x = alongTop ? (right ? 1 - reach : reach) * rect.width : (right ? rect.width : 0)
    const y = alongTop ? (bottom ? rect.height : 0) : (bottom ? 1 - reach : reach) * rect.height
    const travel = between(random, 10, 30)
    // Outward: mostly away from the edge it sits on, with a lean toward its corner.
    const lean = between(random, 0.25, 0.6)
    const dirX = alongTop ? (right ? lean : -lean) : (right ? 1 : -1)
    const dirY = alongTop ? (bottom ? 1 : -1) : (bottom ? lean : -lean)
    const norm = Math.hypot(dirX, dirY)
    return {
      shape: SHAPES[Math.floor(random() * SHAPES.length)],
      x,
      y,
      dx: dirX / norm * travel,
      dy: dirY / norm * travel,
      size: Math.round(between(random, minSize, maxSize)),
      rotate: Math.round(between(random, -40, 40)),
      color: colorAt(x, y, rect),
      duration: Math.round(between(random, 600, MAX_DURATION)),
      delay: delayed ? Math.round(between(random, 0, MAX_DELAY)) : 0
    }
  })
}

const prefersReducedMotion = (): boolean =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Emits a burst around `host` in a fixed layer on <body> (no ancestor overflow can clip it).
 * Pure DOM: no React state, no re-render. Every node removes itself when its animation ends;
 * the returned function removes everything at once (cancel, error, unmount).
 */
export function emitSparkles (host: HTMLElement, count: number, intensity: SparkleIntensity, delayed = true): () => void {
  if (count <= 0 || prefersReducedMotion()) return () => {}
  const rect = host.getBoundingClientRect()
  if (rect.width === 0 || rect.height === 0) return () => {}

  const layer = document.createElement('div')
  layer.className = styles.sparkleLayer
  layer.setAttribute('aria-hidden', 'true')
  Object.assign(layer.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` })
  layer.style.setProperty('--sp-glow', GLOW[intensity])

  for (const spec of planSparkles(count, rect, intensity, Math.random, delayed)) {
    const node = document.createElement('span')
    node.className = styles.sparkle
    node.dataset.shape = spec.shape
    const vars: Record<string, string> = {
      '--sp-x': `${spec.x}px`,
      '--sp-y': `${spec.y}px`,
      '--sp-dx': `${spec.dx}px`,
      '--sp-dy': `${spec.dy}px`,
      '--sp-size': `${spec.size}px`,
      '--sp-rotate': `${spec.rotate}deg`,
      '--sp-color': spec.color
    }
    for (const [name, value] of Object.entries(vars)) node.style.setProperty(name, value)
    node.style.animationDuration = `${spec.duration}ms`
    node.style.animationDelay = `${spec.delay}ms`
    node.addEventListener('animationend', () => {
      node.remove()
      if (layer.childElementCount === 0) layer.remove()
    }, { once: true })
    layer.appendChild(node)
  }
  document.body.appendChild(layer)
  // Safety net when animationend never fires (hidden tab).
  const timer = window.setTimeout(() => layer.remove(), MAX_DELAY + MAX_DURATION + 200)

  return () => {
    window.clearTimeout(timer)
    layer.remove()
  }
}
