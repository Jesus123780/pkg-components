/** Bordes de una columna respecto al borde izquierdo visible del contenedor. */
export interface LaneBox {
  start: number
  end: number
}

/** Una columna cuenta como oculta cuando más de esta fracción de su ancho queda recortada. */
const HIDDEN_FRACTION = 0.25

/** Columnas ocultas a cada lado de un contenedor de ancho `width`. */
export const hiddenLanes = (lanes: readonly LaneBox[], width: number): { left: number, right: number } => {
  let left = 0
  let right = 0
  for (const { start, end } of lanes) {
    const limit = (end - start) * HIDDEN_FRACTION
    // Una columna más ancha que la vista puede estar recortada por ambos lados: cuenta una sola vez.
    if (end - width > limit) right++
    else if (-start > limit) left++
  }
  return { left, right }
}

/** Posición de scroll que deja completa la siguiente columna recortada hacia ese lado. */
export const nextScrollLeft = (
  lanes: readonly LaneBox[],
  width: number,
  scrollLeft: number,
  side: 'left' | 'right'
): number => {
  if (side === 'right') {
    const lane = lanes.find(({ end }) => end > width + 1)
    if (lane === undefined) return scrollLeft + width
    // Más ancha que la vista: se alinea su inicio; si ya lo está, se avanza hasta su final.
    const toEnd = lane.end - width
    return scrollLeft + (lane.start > 1 ? Math.min(toEnd, lane.start) : toEnd)
  }
  const lane = [...lanes].reverse().find(({ start }) => start < -1)
  return Math.max(0, lane === undefined ? 0 : scrollLeft + lane.start)
}
