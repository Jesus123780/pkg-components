/**
 * Keyboard focus shared by the overlays that cover the page (AwesomeModal, LateralModal).
 */
const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(',')

export const getFocusableElements = (container: HTMLElement): HTMLElement[] =>
  Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(element => (
    element.getAttribute('aria-hidden') !== 'true' &&
    element.getAttribute('aria-disabled') !== 'true' &&
    element.getClientRects().length > 0
  ))

/** Elemento con el foco, para devolvérselo al cerrar; null si no hay ninguno en particular. */
export const focusedElement = (): HTMLElement | null => {
  if (typeof document === 'undefined') return null
  const { activeElement } = document
  return activeElement instanceof HTMLElement && activeElement !== document.body ? activeElement : null
}

/**
 * Keeps Tab and Shift+Tab inside the container.
 * @param container - Root element of the overlay.
 * @param event - Tab key press.
 */
export const keepTabInside = (container: HTMLElement, event: KeyboardEvent): void => {
  const elements = getFocusableElements(container)
  const first = elements[0] ?? container
  const last = elements[elements.length - 1] ?? container
  const active = document.activeElement
  const outside = !container.contains(active) || active === container
  const leaving = event.shiftKey ? active === first : active === last
  // From the container itself, Tab reaches the first control on its own; only going back would leave.
  if (elements.length > 0 && active === container && !event.shiftKey) return
  if (elements.length > 0 && !outside && !leaving) return

  event.preventDefault()
  ;(event.shiftKey ? last : first).focus({ preventScroll: true })
}
