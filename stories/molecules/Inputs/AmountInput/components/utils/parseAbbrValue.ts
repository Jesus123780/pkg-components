// ============================================================
// parseAbbrValue.ts
// ============================================================

type Abbreviation = 'k' | 'm' | 'b'

/** Exponente decimal: correr la coma en el texto es exacto; multiplicar daba 4.02 × 1000 = 4019.9999999999995. */
const ABBREVIATION_EXPONENTS: Record<
Abbreviation,
number
> = {
  k: 3,
  m: 6,
  b: 9
}

/**
 * Parses:
 *
 * 10k
 * 10m
 * 10b
 * 1,5m
 *
 * and returns a numeric value.
 *
 * También acepta separador final sin decimales ("1.k" = 1k), como al escribir.
 *
 * Invalid examples return undefined:
 *
 * 10m000
 * 10k000
 * m10
 */
export const parseAbbrValue = (
  value: string,
  decimalSeparator = '.'
): number | undefined => {
  if (!value) {
    return undefined
  }

  const normalizedDecimalSeparator =
    decimalSeparator === ''
      ? '.'
      : decimalSeparator

  const escapedSeparator =
    normalizedDecimalSeparator.replace(
      /[.*+?^${}()|[\]\\]/g,
      '\\$&'
    )

  const regex = new RegExp(
    `^(-?(?:\\d+(?:${escapedSeparator}\\d*)?|${escapedSeparator}\\d+))(k|m|b)$`,
    'i'
  )

  const match =
    value.trim().match(regex)

  if (!match) {
    return undefined
  }

  const numericPart =
    match[1].replace(
      new RegExp(
        escapedSeparator,
        'g'
      ),
      '.'
    )

  const abbreviation =
    match[2].toLowerCase() as Abbreviation

  const numericValue =
    Number(numericPart)

  if (
    !Number.isFinite(
      numericValue
    )
  ) {
    return undefined
  }

  const result =
    Number(
      `${numericPart}e${ABBREVIATION_EXPONENTS[abbreviation]}`
    )

  return Number.isFinite(result)
    ? result
    : undefined
}
