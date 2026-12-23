export interface KeyboardWedgeOptions {
  /** Called with the code a physical reader "typed". */
  onScan: (code: string) => void
  /** Maximum gap between keystrokes of one scan (readers type far faster than people). */
  interKeyMs?: number
  /** Shorter bursts are ordinary typing, not a scan. */
  minLength?: number
  /** Keys that end a scan. Most readers send Enter; some are configured with Tab. */
  terminators?: readonly string[]
  /** Fixed prefix/suffix programmed into the reader, removed from the code. */
  prefix?: string
  suffix?: string
  now?: () => number
}

interface KeyLike {
  key: string
  target: unknown
  ctrlKey: boolean
  metaKey: boolean
  altKey: boolean
  isComposing: boolean
  repeat: boolean
  preventDefault: () => void
}

const isEditable = (target: unknown): boolean => {
  const element = target as { tagName?: string, isContentEditable?: boolean } | null
  if (element === null || typeof element !== 'object') { return false }
  const tag = element.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || element.isContentEditable === true
}

/**
 * Keyboard-wedge reader (USB/Bluetooth scanners that act as a keyboard).
 *
 * A burst of printable keys, each within `interKeyMs` of the previous one and closed by a
 * terminator, is a scan. Typing into a field, shortcuts, IME composition and key repeat are
 * never captured, so the buffer cannot interfere with forms, passwords or navigation.
 * Speed alone does not make a scan: without the terminator nothing is emitted.
 *
 * @param options - Callback and timing.
 * @returns The keydown handler (attach it to `window`) .
 */
export const createKeyboardWedge = (options: KeyboardWedgeOptions): ((event: KeyLike) => void) => {
  const interKeyMs = options.interKeyMs ?? 50
  const minLength = options.minLength ?? 6
  const terminators = options.terminators ?? ['Enter']
  const now = options.now ?? (() => Date.now())
  let chars = ''
  let lastTime = 0

  return (event: KeyLike): void => {
    if (isEditable(event.target) || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) {
      chars = ''
      lastTime = 0
      return
    }
    if (event.repeat) { return }
    const time = now()
    if (time - lastTime > interKeyMs) { chars = '' }
    lastTime = time

    if (terminators.includes(event.key)) {
      let code = chars.replace(/^\s+|\s+$/g, '')
      chars = ''
      if (options.prefix !== undefined && options.prefix !== '' && code.indexOf(options.prefix) === 0) { code = code.slice(options.prefix.length) }
      if (options.suffix !== undefined && options.suffix !== '' && code.slice(-options.suffix.length) === options.suffix) {
        code = code.slice(0, -options.suffix.length)
      }
      if (code.length >= minLength) {
        event.preventDefault()
        options.onScan(code)
      }
      return
    }
    if (event.key.length === 1 && /[\x20-\x7E]/.test(event.key)) { chars += event.key }
  }
}

/**
 * Attaches a keyboard wedge to a target and returns the function that detaches it.
 * @param target - Usually `window`.
 * @param options - See {@link createKeyboardWedge}.
 */
export const attachKeyboardWedge = (
  target: { addEventListener: (type: 'keydown', listener: (event: KeyLike) => void) => void, removeEventListener: (type: 'keydown', listener: (event: KeyLike) => void) => void },
  options: KeyboardWedgeOptions
): (() => void) => {
  const handler = createKeyboardWedge(options)
  target.addEventListener('keydown', handler)
  return () => target.removeEventListener('keydown', handler)
}
