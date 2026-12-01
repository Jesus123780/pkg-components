/** Regla de selección de una lista: `min <= elegidas <= max` (min 0 = opcional). */
export interface ListRule {
  min: number
  max: number
}

export const MAX_SELECTION_LIMIT = 99

const toInt = (value: unknown, fallback: number): number => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? Math.trunc(parsed) : fallback
}

/**
 * Normaliza la regla de una lista (infiere el mínimo de `required` si falta).
 * @param input Valores crudos de la lista.
 * @param input.min Mínimo configurado.
 * @param input.max Máximo configurado.
 * @param input.required Bandera heredada (1 = obligatoria).
 * @returns Regla con `0 <= min <= max` y `max >= 1`.
 */
export const toListRule = (input: { min?: unknown, max?: unknown, required?: unknown }): ListRule => {
  const max = Math.min(MAX_SELECTION_LIMIT, Math.max(1, toInt(input.max, 1)))
  const fallbackMin = Number(input.required) === 1 || input.required === true ? 1 : 0
  const min = input.min === undefined || input.min === null || input.min === ''
    ? fallbackMin
    : toInt(input.min, fallbackMin)
  // required=1 con mínimo 0 es un dato antiguo (antes de la columna): mínimo 1.
  return { min: Math.min(max, Math.max(fallbackMin, min)), max }
}

const plural = (count: number): string => (count === 1 ? 'opción' : 'opciones')

/**
 * Texto de la regla para el comercio y el cliente.
 * @param rule Regla de la lista.
 * @returns Ej.: "Elige hasta 3 opciones.", "Elige entre 1 y 3 opciones."
 */
export const describeListRule = ({ min, max }: ListRule): string => {
  if (min === 0) return `Elige hasta ${max} ${plural(max)}.`
  if (min === max) return `Elige ${min} ${plural(min)}.`
  return `Elige entre ${min} y ${max} opciones.`
}

/**
 * Opciones creadas insuficientes para cumplir el mínimo.
 * @param optionsCount Opciones creadas en la lista.
 * @param rule Regla de la lista.
 * @returns Mensaje o null si la lista está lista para vender.
 */
export const getListSetupWarning = (optionsCount: number, { min }: ListRule): string | null => {
  const needed = Math.max(1, min)
  if (optionsCount >= needed) return null
  return optionsCount === 0
    ? 'Agrega al menos una opción.'
    : `Agrega ${needed - optionsCount} ${plural(needed - optionsCount)} más para cumplir el mínimo.`
}
