/**
 * Atajos de teclado del POS. F2 y F4 no están reservados por Chrome/Electron (sí F1, F3, F5,
 * F6, F7, F11, F12). Enter NO se asigna: los lectores de código de barras terminan cada lectura
 * con Enter y nunca deben registrar una venta.
 */
export type PosShortcutAction = 'search' | 'checkout'

export const POS_SHORTCUTS: Readonly<Record<PosShortcutAction, string>> = Object.freeze({
  search: 'F2',
  checkout: 'F4'
})

export type ShortcutKeyEvent = Pick<KeyboardEvent, 'key' | 'repeat' | 'isComposing' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey' | 'defaultPrevented'>

/**
 * Acción asociada a una tecla, o null. Ignora repetición (tecla mantenida), composición (IME),
 * modificadores (no pisar atajos del sistema) y eventos ya atendidos por otro componente.
 * @param event evento de teclado
 * @param map asignación de teclas (configurable)
 */
export function resolvePosShortcut (event: ShortcutKeyEvent, map: Readonly<Record<PosShortcutAction, string>> = POS_SHORTCUTS): PosShortcutAction | null {
  if (event.repeat || event.isComposing || event.defaultPrevented) return null
  if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return null
  const entry = (Object.keys(map) as PosShortcutAction[]).find(action => map[action] === event.key)
  return entry ?? null
}

const isRendered = (element: Element): boolean =>
  element.getClientRects().length > 0 && element.closest('[aria-hidden="true"],[inert]') === null

/**
 * Primer elemento visible (con caja y fuera de zonas aria-hidden/inert), o null. El buscador del
 * POS existe en dos ubicaciones (panel de controles y encabezado colapsado): actúa la que se ve.
 * @param candidates elementos candidatos en orden de preferencia
 */
export function pickVisible<T extends Element> (candidates: ReadonlyArray<T | null>): T | null {
  return candidates.find((element): element is T => element !== null && isRendered(element)) ?? null
}

/**
 * true si hay un diálogo modal abierto que no contiene al POS (comentario de producto, escáner,
 * vista previa, etc.): los atajos no deben abrir el cobro detrás de él ni robarle el foco.
 * Un diálogo que contiene a `root` (la variante modal del propio POS) no bloquea.
 * @param root nodo del POS que recibe el atajo
 */
export function isCoveredByOtherDialog (root: Element): boolean {
  const doc = root.ownerDocument
  const active = doc.activeElement
  const activeDialog = active?.closest('[aria-modal="true"],[role="dialog"],[role="alertdialog"]') ?? null
  if (activeDialog !== null && !activeDialog.contains(root)) return true
  return Array.from(doc.querySelectorAll('[aria-modal="true"]'))
    .some(dialog => !dialog.contains(root) && isRendered(dialog))
}
