'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { type SalesComposition, resolveSalesComposition } from './sales-composition'

const readDeviceShortSide = (): number | null => {
  if (typeof window === 'undefined' || window.screen == null) return null
  const { width, height } = window.screen
  return Math.min(width, height)
}

/**
 * Mide el contenedor del punto de venta y resuelve su composición. Devuelve un ref de callback:
 * la primera medida ocurre al montar el nodo (antes del primer pintado), sin parpadeo de la
 * composición de escritorio en un teléfono.
 */
export const useSalesComposition = (): { composition: SalesComposition, containerRef: (node: HTMLElement | null) => void } => {
  const [composition, setComposition] = useState<SalesComposition>('split')
  const observerRef = useRef<ResizeObserver | null>(null)

  const measure = useCallback((width: number) => {
    const next = resolveSalesComposition({ containerWidth: width, deviceShortSide: readDeviceShortSide() })
    setComposition(previous => (previous === next ? previous : next))
  }, [])

  const containerRef = useCallback((node: HTMLElement | null) => {
    observerRef.current?.disconnect()
    observerRef.current = null
    if (node === null) return
    measure(node.getBoundingClientRect().width)
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(entries => {
      const entry = entries[entries.length - 1]
      if (entry !== undefined) measure(entry.contentRect.width)
    })
    observer.observe(node)
    observerRef.current = observer
  }, [measure])

  useEffect(() => () => { observerRef.current?.disconnect() }, [])

  return { composition, containerRef }
}
