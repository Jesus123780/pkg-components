'use client'

import { useCallback, useRef, useSyncExternalStore } from 'react'

/**
 * Reloj compartido: un único temporizador para todos los suscriptores, alineado al cambio de
 * segundo. Cada lectura usa Date.now(), así un temporizador atrasado (pestaña en segundo plano,
 * suspensión de Electron) no acumula desfase: el siguiente tic ya trae la hora real. Al volver a
 * ser visible o recuperar el foco se emite un tic inmediato.
 */
type Listener = () => void

const listeners = new Set<Listener>()
let current = Date.now()
let timer: ReturnType<typeof setTimeout> | null = null

const emit = (): void => {
  current = Date.now()
  listeners.forEach(listener => listener())
}

const scheduleNext = (): void => {
  if (timer !== null) clearTimeout(timer)
  timer = setTimeout(() => {
    emit()
    scheduleNext()
  }, 1000 - (Date.now() % 1000) + 4)
}

const resync = (): void => {
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
  emit()
  scheduleNext()
}

const start = (): void => {
  current = Date.now()
  scheduleNext()
  if (typeof window === 'undefined') return
  document.addEventListener('visibilitychange', resync)
  window.addEventListener('focus', resync)
  window.addEventListener('pageshow', resync)
}

const stop = (): void => {
  if (timer !== null) clearTimeout(timer)
  timer = null
  if (typeof window === 'undefined') return
  document.removeEventListener('visibilitychange', resync)
  window.removeEventListener('focus', resync)
  window.removeEventListener('pageshow', resync)
}

const subscribe = (listener: Listener): (() => void) => {
  listeners.add(listener)
  if (listeners.size === 1) start()
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) stop()
  }
}

/** Número de suscriptores activos (diagnóstico y pruebas). */
export const clockSubscriberCount = (): number => listeners.size

/** Instante actual; vuelve a renderizar cada segundo. Úsalo solo en componentes pequeños. */
export const useNow = (): number => useSyncExternalStore(subscribe, () => current, () => current)

/**
 * Valor derivado del reloj. El componente solo se vuelve a renderizar cuando el valor cambia
 * (comparación por identidad), así una cuadrícula puede depender del día o del estado de sus
 * franjas sin renderizarse cada segundo. El selector debe devolver un primitivo.
 */
export const useClockValue = <T extends string | number | boolean>(select: (now: number) => T): T => {
  const selectRef = useRef(select)
  selectRef.current = select
  const getSnapshot = useCallback(() => selectRef.current(current), [])
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}
