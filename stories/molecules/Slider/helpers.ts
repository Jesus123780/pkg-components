export type SlidesPerView = number | 'auto'

export interface CarouselBreakpoint {
  slidesPerView?: number | string
  spaceBetween?: number | string
}

export interface CarouselLayout {
  slidesPerView: SlidesPerView
  spaceBetween: number
}

/** Los navegadores redondean scrollLeft: por debajo de 1px se considera la misma posición. */
const TOLERANCE = 1

/** Duración máxima (ms) para tratar el arrastre como un gesto rápido que avanza al menos una diapositiva. */
const QUICK_SWIPE_MS = 300

const toSlidesPerView = (value: number | string | undefined, fallback: SlidesPerView): SlidesPerView => {
  if (value === 'auto') return 'auto'
  const amount = Number(value)
  return Number.isFinite(amount) && amount > 0 ? amount : fallback
}

const toSpace = (value: number | string | undefined, fallback: number): number => {
  const amount = typeof value === 'string' ? Number.parseFloat(value) : value
  return amount !== undefined && Number.isFinite(amount) && amount >= 0 ? amount : fallback
}

/** Aplica el breakpoint más ancho (min-width) que cumpla el ancho de la ventana. */
export const resolveLayout = (
  base: CarouselLayout,
  breakpoints: Record<string, CarouselBreakpoint> | undefined,
  windowWidth: number
): CarouselLayout => {
  const match = Object.keys(breakpoints ?? {})
    .map(Number)
    .filter(width => Number.isFinite(width) && width <= windowWidth)
    .sort((a, b) => b - a)[0]
  const options = match === undefined ? undefined : breakpoints?.[String(match)]
  return {
    slidesPerView: toSlidesPerView(options?.slidesPerView, base.slidesPerView),
    spaceBetween: toSpace(options?.spaceBetween, base.spaceBetween)
  }
}

/** Posiciones de parada: el inicio de cada diapositiva, sin pasar del final ni repetir paradas. */
export const snapPoints = (offsets: number[], maxScroll: number): number[] => {
  if (maxScroll <= TOLERANCE) return [0]
  return offsets
    .map(offset => Math.min(Math.max(offset, 0), maxScroll))
    .filter((offset, index, all) => index === 0 || offset - all[index - 1] > TOLERANCE)
}

export const nearestSnap = (points: number[], position: number): number =>
  points.reduce((best, point, index) =>
    Math.abs(point - position) < Math.abs(points[best] - position) ? index : best, 0)

/**
 * Parada al soltar un arrastre. `distance` es positiva cuando el contenido avanza. Un gesto rápido
 * va a la siguiente parada en su dirección; uno lento, a la más cercana.
 */
export const releaseSnap = (points: number[], position: number, distance: number, elapsed: number): number => {
  if (elapsed > QUICK_SWIPE_MS || distance === 0) return nearestSnap(points, position)
  if (distance > 0) {
    const next = points.findIndex(point => point >= position - TOLERANCE)
    return next === -1 ? points.length - 1 : next
  }
  const previous = points.filter(point => point <= position + TOLERANCE).length - 1
  return Math.max(previous, 0)
}
