/**
 * Formato numérico global (separadores de miles y decimales).
 *
 * Lo fija la app (p. ej. con la configuración de la tienda) y lo leen todas las
 * funciones `numberFormat` del paquete. Vive en `globalThis` bajo un símbolo
 * registrado para que haya una sola fuente aunque el paquete se cargue dos veces
 * (npm link, chunks de Next).
 */
export type NumberLocale = 'es-CO' | 'en-US'

export const DEFAULT_NUMBER_LOCALE: NumberLocale = 'es-CO'

const LOCALE_KEY = Symbol.for('app.numberFormat.locale')

type GlobalWithLocale = typeof globalThis & { [LOCALE_KEY]?: NumberLocale }

const SUPPORTED: readonly NumberLocale[] = ['es-CO', 'en-US']

export const isNumberLocale = (value: unknown): value is NumberLocale =>
  typeof value === 'string' && (SUPPORTED as readonly string[]).includes(value)

/** Formato numérico activo. */
export const getNumberLocale = (): NumberLocale =>
  (globalThis as GlobalWithLocale)[LOCALE_KEY] ?? DEFAULT_NUMBER_LOCALE

/**
 * Cambia el formato numérico de toda la app. Valores no soportados se ignoran.
 * @param locale 'es-CO' (1.234,56) o 'en-US' (1,234.56)
 * @returns El formato que quedó activo.
 */
export const setNumberLocale = (locale: unknown): NumberLocale => {
  if (isNumberLocale(locale)) {
    (globalThis as GlobalWithLocale)[LOCALE_KEY] = locale
  }
  return getNumberLocale()
}

/** Monedas que se pueden configurar en la tienda. */
export type NumberCurrency = 'COP' | 'USD' | 'MXN' | 'PEN' | 'EUR'

export const DEFAULT_NUMBER_CURRENCY: NumberCurrency = 'COP'

const CURRENCY_KEY = Symbol.for('app.numberFormat.currency')

type GlobalWithCurrency = typeof globalThis & { [CURRENCY_KEY]?: NumberCurrency }

const CURRENCIES: readonly NumberCurrency[] = ['COP', 'USD', 'MXN', 'PEN', 'EUR']

export const isNumberCurrency = (value: unknown): value is NumberCurrency =>
  typeof value === 'string' && (CURRENCIES as readonly string[]).includes(value)

/** Moneda activa (símbolo con que `numberFormat` muestra los montos). */
export const getNumberCurrency = (): NumberCurrency =>
  (globalThis as GlobalWithCurrency)[CURRENCY_KEY] ?? DEFAULT_NUMBER_CURRENCY

/**
 * Cambia la moneda de toda la app. Valores no soportados se ignoran.
 * @param currency código ISO (COP, USD, MXN, PEN, EUR)
 * @returns La moneda que quedó activa.
 */
export const setNumberCurrency = (currency: unknown): NumberCurrency => {
  if (isNumberCurrency(currency)) {
    (globalThis as GlobalWithCurrency)[CURRENCY_KEY] = currency
  }
  return getNumberCurrency()
}

/**
 * Formatea con el formato numérico global. Para usar en vez de
 * `new Intl.NumberFormat('es-CO', …)`.
 * @param value número (o bigint, para montos exactos) a formatear
 * @param options opciones de Intl.NumberFormat
 * @returns texto formateado ('' si no es número)
 */
export const formatNumber = (value: number | bigint, options?: Intl.NumberFormatOptions): string => {
  if (typeof value === 'number' && !Number.isFinite(value)) return ''
  return new Intl.NumberFormat(getNumberLocale(), options).format(value)
}

/** Separadores del formato numérico activo (para inputs de montos). */
export const getNumberSeparators = (locale: NumberLocale = getNumberLocale()): { group: string, decimal: string } =>
  locale === 'en-US' ? { group: ',', decimal: '.' } : { group: '.', decimal: ',' }

/**
 * Símbolo de la moneda activa ("$", "€"…), para prefijos de inputs y etiquetas.
 * @param currency moneda (por defecto la global)
 * @returns símbolo corto
 */
export const getCurrencySymbol = (currency: string = getNumberCurrency(), locale: NumberLocale = getNumberLocale()): string => {
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay: 'narrowSymbol' })
      .formatToParts(0).find(part => part.type === 'currency')?.value ?? currency
  } catch {
    return currency
  }
}

interface ExactMoneyOptions {
  locale?: NumberLocale
  /** Moneda (por defecto la global). */
  currency?: string
  /** Oculta ",00" cuando los centavos son cero. */
  hideZeroCents?: boolean
  /** Texto si el valor no es válido. */
  fallback?: string
}

/**
 * Monto exacto, sin pasar por float, con el formato numérico y la moneda globales.
 * Acepta texto decimal del backend ("-12345.6", "8000") o centavos en bigint.
 * es-CO: "$ 12.345,60" · en-US: "$12,345.60". Negativos con "−".
 * @param value texto decimal o bigint en unidades menores (centavos)
 * @param options moneda, centavos y fallback
 * @returns texto formateado
 */
export const formatExactMoney = (value: string | bigint | null | undefined, options: ExactMoneyOptions = {}): string => {
  const { currency = getNumberCurrency(), hideZeroCents = false, fallback = '—' } = options
  let negative = false
  let units: string
  let cents: string
  if (typeof value === 'bigint') {
    negative = value < BigInt(0)
    const digits = (negative ? -value : value).toString().padStart(3, '0')
    units = digits.slice(0, -2)
    cents = digits.slice(-2)
  } else {
    const text = `${value ?? ''}`.trim()
    const match = /^(-)?(\d+)(?:\.(\d+))?$/.exec(text)
    if (match === null) return fallback
    negative = match[1] === '-'
    units = match[2].replace(/^0+(?=\d)/, '')
    cents = (match[3] ?? '').padEnd(2, '0').slice(0, 2)
  }
  const locale = options.locale ?? getNumberLocale()
  const { group, decimal } = getNumberSeparators(locale)
  const grouped = units.replace(/\B(?=(\d{3})+(?!\d))/g, group)
  const decimals = hideZeroCents && /^0+$/.test(cents) ? '' : `${decimal}${cents}`
  const isZero = /^0+$/.test(units) && /^0+$/.test(cents)
  const sign = negative && !isZero ? '−' : ''
  const gap = locale === 'en-US' ? '' : ' '
  return `${sign}${getCurrencySymbol(currency, locale)}${gap}${grouped}${decimals}`
}

/**
 * Convierte a número sin destruir decimales:
 *  - un `number` se usa tal cual;
 *  - un string con formato del locale activo ("1.234,56" o "1,234.56") se interpreta con ese locale;
 *  - un string "crudo" de API ("140618.43", "8000") se interpreta como JS.
 * @param value valor a convertir
 * @param locale formato con el que se escribió el texto
 * @returns número o NaN
 */
export const parseLocaleNumber = (value: string | number, locale: NumberLocale = getNumberLocale()): number => {
  if (typeof value === 'number') return value
  const raw = `${value}`.trim().replace(/\s/g, '').replace(/[^\d.,-]/g, '')
  if (raw === '') return Number.NaN
  const [group, decimal] = locale === 'en-US' ? [',', '.'] : ['.', ',']
  const groupRe = new RegExp(`\\${group}`, 'g')
  // Usa el separador decimal del locale: "1.234,56" (es-CO) / "1,234.56" (en-US).
  if (raw.includes(decimal) && raw.includes(group)) {
    return parseFloat(raw.replace(groupRe, '').replace(decimal, '.'))
  }
  // Solo separador de miles en grupos de 3: "14.061.843" (es-CO) / "14,061,843" (en-US).
  if (new RegExp(`^-?\\d{1,3}(\\${group}\\d{3})+$`).test(raw)) {
    return parseFloat(raw.replace(groupRe, ''))
  }
  // Solo coma: decimal en es-CO ("8,5"); en en-US ya se trató como miles arriba.
  if (raw.includes(',') && !raw.includes('.')) {
    return parseFloat(raw.replace(',', '.'))
  }
  return parseFloat(raw)
}
