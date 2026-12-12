import { useEffect, useState } from 'react'

/**
 * Devuelve `value` solo después de que deje de cambiar durante `delayMs`.
 * Útil para búsquedas: evita una petición por cada pulsación.
 *
 * @param value Valor en tiempo real (p. ej. el texto del input).
 * @param delayMs Espera en milisegundos antes de propagar el valor.
 * @returns Valor estabilizado.
 */
export const useDebouncedValue = <T,>(value: T, delayMs = 300): T => {
  const [debounced, setDebounced] = useState<T>(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])

  return debounced
}
