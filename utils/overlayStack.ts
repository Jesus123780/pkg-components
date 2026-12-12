/**
 * Shared stack of open overlays (AwesomeModal, LateralModal).
 *
 * Every overlay listens for Escape on `window`; without coordination one key
 * press closes all of them. Each overlay registers here while it is open and
 * only the topmost one reacts to the keyboard.
 */

export interface OverlayEntry {
  /** Root element of the overlay, used to resolve nesting in the DOM. */
  getElement?: () => HTMLElement | null
}

const stack: OverlayEntry[] = []

/**
 * True when an overlay already closed on the current Escape key press
 * (keydown), so overlays that close on keyup skip that same press.
 */
let escapeConsumed = false
let listening = false

const onEscapeKeyDown = (event: KeyboardEvent): void => {
  if (event.key === 'Escape' && !event.repeat) {
    escapeConsumed = false
  }
}

/**
 * Registers an open overlay. Returns the function that removes it.
 * @param entry - Overlay identity (stable object per instance).
 * @returns Unregister callback.
 */
export const registerOverlay = (entry: OverlayEntry): (() => void) => {
  stack.push(entry)

  if (!listening && typeof window !== 'undefined') {
    // Capture phase: runs before any overlay handler of the same key press.
    window.addEventListener('keydown', onEscapeKeyDown, true)
    listening = true
  }

  return () => {
    const index = stack.indexOf(entry)

    if (index !== -1) {
      stack.splice(index, 1)
    }

    if (stack.length === 0 && listening && typeof window !== 'undefined') {
      window.removeEventListener('keydown', onEscapeKeyDown, true)
      listening = false
    }
  }
}

/**
 * Whether the overlay is the topmost one: the last opened, or an overlay
 * rendered inside it (nested overlays sit above their container even when
 * both were mounted at the same time).
 * @param entry - Overlay identity used on `registerOverlay`.
 * @returns True when the overlay should handle the keyboard.
 */
export const isTopOverlay = (entry: OverlayEntry): boolean => {
  if (!stack.includes(entry)) {
    return false
  }

  let top = stack[stack.length - 1]

  // Bounded: each step moves to a strictly nested element.
  for (let step = 0; step < stack.length; step += 1) {
    const container = top.getElement?.() ?? null

    if (container === null) {
      break
    }

    const nested = stack.find(candidate => {
      if (candidate === top) {
        return false
      }

      const element = candidate.getElement?.() ?? null

      return element !== null && element !== container && container.contains(element)
    })

    if (nested === undefined) {
      break
    }

    top = nested
  }

  return top === entry
}

/** Marks the current Escape key press as already used to close an overlay. */
export const markEscapeConsumed = (): void => {
  escapeConsumed = true
}

/**
 * @returns True when an overlay already closed on the current Escape press.
 */
export const wasEscapeConsumed = (): boolean => escapeConsumed
