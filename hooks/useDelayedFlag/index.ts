import { useEffect, useState } from 'react'

/**
 * `true` solo si `active` se mantiene durante `delay` ms y `false` de inmediato: evita que un indicador
 * de carga parpadee en operaciones instantáneas.
 */
export const useDelayedFlag = (active: boolean, delay = 150): boolean => {
  const [elapsed, setElapsed] = useState(false)
  useEffect(() => {
    if (!active) {
      setElapsed(false)
      return undefined
    }
    const timer = setTimeout(() => setElapsed(true), delay)
    return () => clearTimeout(timer)
  }, [active, delay])
  return active && elapsed
}
