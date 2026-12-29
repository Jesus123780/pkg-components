import { useEffect, useLayoutEffect, useState } from 'react'

/** Layout effect on the client, plain effect during server rendering. */
export const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

const FALLBACK_WIDTH = 720

/**
 * Tracks the width of an element. The SVG is drawn 1:1 in pixels, so circles
 * stay circles and text is never stretched.
 *
 * The element arrives through a callback ref kept in state: the plot is not
 * mounted while the chart shows an empty state, and it must be measured as
 * soon as it appears.
 *
 * @returns The callback ref and the current width in px (a fallback before the first measure),
 * and whether it was measured.
 */
export const useElementWidth = (): [(element: HTMLElement | null) => void, number, boolean] => {
  const [element, setElement] = useState<HTMLElement | null>(null)
  const [width, setWidth] = useState<number | null>(null)

  useIsomorphicLayoutEffect(() => {
    if (element == null) return undefined
    const measure = (): void => {
      const next = Math.round(element.getBoundingClientRect().width)
      if (next > 0) setWidth((previous) => (previous === next ? previous : next))
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [element])

  return [setElement, width ?? FALLBACK_WIDTH, width !== null]
}
