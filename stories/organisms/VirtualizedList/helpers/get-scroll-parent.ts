/**
 * Returns the nearest ancestor that scrolls vertically, or null when the
 * document itself is the scroller.
 */
export const getScrollParent = (el: HTMLElement | null): HTMLElement | null => {
  let node = el?.parentElement ?? null
  while (node != null && node !== document.body && node !== document.documentElement) {
    const { overflowY } = window.getComputedStyle(node)
    if (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') return node
    node = node.parentElement
  }
  return null
}
