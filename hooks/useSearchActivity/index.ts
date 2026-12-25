import { useDebouncedValue } from '../useDebouncedValue'
import { useDelayedFlag } from '../useDelayedFlag'

/** Pausa sin teclear tras la que se da por terminada la escritura; supera el retardo habitual de consulta (300 ms). */
export const TYPING_IDLE_MS = 500

/**
 * `true` mientras se escribe en un buscador o su consulta sigue en curso, sin hueco entre ambas.
 * El valor inicial y el campo vacío no cuentan como escritura.
 */
export const useSearchActivity = (query: string, loading = false): boolean => {
  const settledQuery = useDebouncedValue(query, TYPING_IDLE_MS)
  const typing = Boolean(query) && query !== settledQuery
  return useDelayedFlag(typing || loading)
}
