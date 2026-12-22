/**
 * Composición visual del punto de venta.
 *
 * - `split`: catálogo y carrito a la vez (escritorio, tablet, Electron). Es la distribución de siempre.
 * - `compact`: una vista por vez (catálogo o carrito) con barra inferior; pensada para teléfonos.
 *
 * La decisión usa el ancho real del contenedor (la variante embebida no ocupa toda la ventana) y el
 * tamaño del dispositivo, nunca el user-agent. Un teléfono queda en `compact` también en horizontal:
 * su lado corto no cambia al rotar, así que la composición no se remonta al girarlo ni al abrir el
 * teclado virtual.
 */
export type SalesComposition = 'split' | 'compact'

/**
 * Ancho mínimo del contenedor para mostrar catálogo y carrito a la vez: dos columnas de 440 px
 * (`ResisesColumns lastMinWidth`). Por debajo la distribución partida ya desbordaba y dejaba el
 * carrito cortado, así que la compacta no le quita nada a ninguna pantalla donde cabía.
 */
export const SPLIT_MIN_WIDTH = 880

/** Lado corto (px CSS) por debajo del cual el dispositivo se trata como teléfono. */
export const PHONE_MAX_SHORT_SIDE = 600

export interface SalesCompositionInput {
  /** Ancho disponible del punto de venta en px CSS; null si aún no se midió. */
  containerWidth: number | null
  /** Lado corto de la pantalla del dispositivo en px CSS; null si se desconoce. */
  deviceShortSide: number | null
}

const isMeasure = (value: number | null): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0

export const resolveSalesComposition = ({ containerWidth, deviceShortSide }: SalesCompositionInput): SalesComposition => {
  if (isMeasure(deviceShortSide) && deviceShortSide < PHONE_MAX_SHORT_SIDE) return 'compact'
  if (isMeasure(containerWidth) && containerWidth < SPLIT_MIN_WIDTH) return 'compact'
  return 'split'
}

/* =========================================================
   Navegación de la composición compacta
========================================================= */

/** Vista visible en `compact`. En `split` no aplica: ambas están en pantalla. */
export type CompactView = 'catalog' | 'cart'

export type CompactViewEvent =
  | { type: 'OPEN_CART' }
  | { type: 'BACK_TO_CATALOG' }
  /** La venta se registró o el carrito se vació desde fuera (venta en espera, envío a mesa). */
  | { type: 'CART_EMPTIED' }
  /** Se retomó una venta en espera: se muestra lo recuperado. */
  | { type: 'CART_RESTORED' }

/**
 * Transición pura de la vista. Solo decide qué se muestra: nunca toca el carrito, que vive en
 * `useSales`. Vaciar el carrito devuelve al catálogo (no hay nada que revisar).
 */
export const nextCompactView = (view: CompactView, event: CompactViewEvent): CompactView => {
  switch (event.type) {
    case 'OPEN_CART':
    case 'CART_RESTORED':
      return 'cart'
    case 'BACK_TO_CATALOG':
    case 'CART_EMPTIED':
      return 'catalog'
    default:
      return view
  }
}
