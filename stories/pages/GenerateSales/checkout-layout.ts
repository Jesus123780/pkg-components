/**
 * Presentación del panel «Completar venta»: ancho y modo. No toca montos ni validaciones:
 * ambos modos renderizan el mismo estado del checkout.
 */

/** Clásico: el orden de siempre. Ágil: el efectivo recibido sube junto al medio de pago. */
export type CheckoutMode = 'classic' | 'agile'

export interface CheckoutLayout {
  /** Ancho elegido en px; null = ancho por defecto (compacto). */
  width: number | null
  mode: CheckoutMode
}

export const CHECKOUT_LAYOUT_DEFAULT: CheckoutLayout = { width: null, mode: 'classic' }

export const CHECKOUT_WIDTH = {
  min: 380,
  compact: 420,
  standard: 560,
  /** Desde aquí el panel usa dos columnas (formulario | resumen y confirmación). */
  wide: 720,
  expandedMax: 960,
  absoluteMax: 1100
} as const

/** Por debajo de este ancho de ventana el panel ocupa la pantalla completa. */
export const CHECKOUT_FULLSCREEN_BELOW = 640

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, Math.round(value)))

/** Ancho máximo permitido: deja ver el borde del POS detrás del panel. */
export function maxCheckoutWidth (viewport: number): number {
  return Math.max(CHECKOUT_WIDTH.min, Math.min(CHECKOUT_WIDTH.absoluteMax, viewport - 48))
}

/** Preset «expandido»: 720–960 px según la ventana, sin pasar del máximo. */
export function expandedCheckoutWidth (viewport: number): number {
  return Math.min(maxCheckoutWidth(viewport), clamp(viewport * 0.62, CHECKOUT_WIDTH.wide, CHECKOUT_WIDTH.expandedMax))
}

export function isCheckoutFullscreen (viewport: number): boolean {
  return viewport < CHECKOUT_FULLSCREEN_BELOW
}

/** Ancho efectivo en px para la ventana actual. */
export function resolveCheckoutWidth (layout: CheckoutLayout, viewport: number): number {
  if (isCheckoutFullscreen(viewport)) return viewport
  return clamp(layout.width ?? CHECKOUT_WIDTH.compact, CHECKOUT_WIDTH.min, maxCheckoutWidth(viewport))
}

/** Lee una preferencia guardada; cualquier valor desconocido vuelve al valor por defecto. */
export function parseCheckoutLayout (raw: unknown): CheckoutLayout {
  if (raw === null || typeof raw !== 'object') return CHECKOUT_LAYOUT_DEFAULT
  const value = raw as { width?: unknown, mode?: unknown }
  const width = typeof value.width === 'number' && Number.isFinite(value.width) && value.width >= CHECKOUT_WIDTH.min && value.width <= CHECKOUT_WIDTH.absoluteMax
    ? Math.round(value.width)
    : null
  const mode: CheckoutMode = value.mode === 'agile' ? 'agile' : 'classic'
  return { width, mode }
}
