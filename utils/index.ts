/* eslint-disable @typescript-eslint/explicit-function-return-type */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
import { getNumberCurrency, getNumberLocale, parseLocaleNumber } from './numberLocale'

export * from './constanst'
export * from './test/linkRedirect'

// GridStack utilities
export { GridEventEmitter, EventEmitter, type GridStackEventMap, type GridStackEventType } from './eventSystem'
export { GridStackUtils } from './gridstackUtils'
export { GridLayoutUtils, type GridNode, type GridRect, type CollisionResult } from './gridLayout'
export { DDUtils, type DDPosition, type DDSize, type DDEvent, type DragTransform } from './dragDropHelpers'

// Re-export as namespace
export * as EventUtils from './eventSystem'
export * as LayoutUtils from './gridLayout'
export * as DragDropUtils from './dragDropHelpers'

export const getGlobalStyle = (token: string) => {
  return `var(${token})`
}

export const validateEmail = (email: string) => {
  const re = /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
  return re.test(email)
}

export * from './numberLocale'

/**
 * Formatea un número (por defecto como moneda con 2 decimales).
 * Separadores: formato numérico global (`setNumberLocale`).
 * Moneda: la global (`setNumberCurrency`) salvo que se pase `currency`.
 * Ambos vienen de la configuración de la tienda.
 * @param {number|string|null|undefined} value - The value to format
 * @param {Object} options - Formatting options
 * @returns {string|number|null|undefined}
 */
type SupportedCurrency = 'COP' | 'USD' | 'EUR' | 'MXN' | 'PEN'

export const numberFormat = (
  value: number | string | null | undefined,
  options: {
    currency?: SupportedCurrency
    minimumFractionDigits?: number
    maximumFractionDigits?: number
    style?: 'currency' | 'decimal' | 'percent'
    notation?: 'standard' | 'scientific' | 'engineering' | 'compact'
    currencyDisplay?: 'symbol' | 'narrowSymbol' | 'code' | 'name'
  } = {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    style: 'currency',
    notation: 'standard'
  }
) => {
  if (value === null || value === undefined) return value

  const locale = getNumberLocale()
  const numericValue = parseLocaleNumber(value, locale)

  if (!Number.isNaN(numericValue)) {
    // Respeta el estilo recibido; solo usa 'currency' por defecto.
    const style = options.style ?? 'currency'
    // Sin moneda explícita usa la de la tienda (setNumberCurrency).
    const currency = options.currency ?? getNumberCurrency()

    const settings: Intl.NumberFormatOptions = {
      ...options,
      style,
      // 'currency' solo es válido (y requerido) cuando el estilo es moneda.
      // narrowSymbol: "$" en vez de "COP"/"US$" sin importar el formato numérico.
      ...(style === 'currency' ? { currency, currencyDisplay: options.currencyDisplay ?? 'narrowSymbol' } : {})
    }

    return new Intl.NumberFormat(locale, settings).format(numericValue)
  }

  return value
}

/**
 * Valida si un número de teléfono tiene el formato (XXX) XXX-XXXX.
 * El formato esperado es: (123) 456-7890.
 * @param {string} phoneNumber - El número de teléfono a validar.
 * @return {boolean} Retorna true si el número de teléfono es válido, false en caso contrario.
 * @example true or false
 */
export const validatePhoneNumber = (phoneNumber: string) => {
  const regex = /^\(\d{3}\) \d{3}-\d{4}$/
  return regex.test(phoneNumber)
}

export const isNull = (dato: string) => {
  return !!(!dato || dato === '')
}

export const isNumeric = (dato: string) => {
  return !!(isNaN(dato as any) && dato !== '' && dato !== undefined && dato !== null)
}
export const isPassword = (dato: string) => {
  const validar = /^(?=\w*\d)(?=\w*[A-Z])(?=\w*[a-z])\S{8,16}$/
  if (validar.test(dato)) {
    return false
  }
  return true
}
export const isCC = (dato: string) => {
  const validar = /^((\d{8})|(\d{10})|(\d{11})|(\d{6}-\d{5}))?$/gm
  if (validar.test(dato)) {
    return false
  } return true
}

export const valNit = (nit: string) => {
  let nd: RegExpExecArray | null; let add = 0
  // eslint-disable-next-line no-cond-assign
  if ((nd = /^(\d+)-(\d|k)$/i.exec(nit)) != null) {
    const checkDigit = nd[2].toLowerCase() === 'k' ? 10 : Number.parseInt(nd[2], 10)
    for (let i = 0; i < nd[1].length; i++) {
      add += ((((i - nd[1].length) * -1) + 1) * Number(nd[1][i]))
    }
    return ((11 - (add % 11)) % 11) === checkDigit
  }
  return false
}
export const onlyLetters = (dato: string) => {
  const validar = /^[A-Za-zÁÉÍÓÚáéíóúñÑ ]+$/g
  if (!validar.test(dato) && dato !== '' && dato !== undefined && dato !== null) {
    return true
  } return false
}

export const rangeLength = (dato: string, min: number, max: number) => {
  if (dato !== undefined && dato !== '' && dato !== null) {
    if ((dato.length < min) || (dato.length > max)) {
      return true
    } return false
  } return false
}

export const Match = (dato1: any, dato2: any) => {
  if (dato1 !== dato2) {
    return true
  } return false
}

export const isEmail = (email: string) => {
  const value = email?.trim()
  const emailPattern = /^[-\w.%+]{1,64}@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i
  return Boolean(value && !emailPattern.test(value))
}

export const passwordConfirm = (value: string, valueConfirm: string) => { return !(value === valueConfirm) }

export const ROUTES = Object.freeze({
  index: '/',
  home: '/home',
  register: '/register',
  dashboard: '/dashboard',
  profile: '/profile',
  categories: '/categories',
  orders: '/orders',
  products: '/products',
  notFound: '/404',
  serverError: '/500',
  // NO LAYOUT
  'verify-email': '/verify-email',
  'forgot-password': '/forgot-password',
  'reset-password': '/reset-password',
  merchant: '/merchant',
  login: '/login',
  success: '/merchant/success',
  configuration: '/configuration',
  'configuration-store': '/configuration/store',
  'configuration-payment': '/configuration/payment',
  'configuration-shipping': '/configuration/shipping',
  'configuration-legal': '/configuration/legal',
  'configuration-appearance': '/configuration/appearance',
  'configuration-users': '/configuration/users',
  'configuration-roles': '/configuration/roles'
})

/* =========================================
   PRODUCT AVAILABILITY (read-only helpers)
   dayAvailable follows Date.getDay(): 0 = Sunday ... 6 = Saturday.
   startDate / endDate are 24h "HH:mm" strings.
========================================= */

export interface AvailabilityRecordLike {
  dayAvailable?: number | null
  startDate?: string | null
  endDate?: string | null
  state?: number | null
}

const AVAILABILITY_TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/

/** Converts "HH:mm" into minutes since midnight, or null when invalid. */
const availabilityTimeToMinutes = (time?: string | null): number | null => {
  if (time === null || time === undefined || time === '') return null
  if (!AVAILABILITY_TIME_PATTERN.test(time)) return null
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

/**
 * Returns true when the product is available at `now`.
 * Rules:
 *  - No records            -> available (treated as "available all week").
 *  - Records but none today -> NOT available.
 *  - A range today covering `now` -> available (supports overnight ranges).
 */
export const isProductAvailableNow = (
  records?: AvailabilityRecordLike[] | null,
  now: Date = new Date()
): boolean => {
  if (!Array.isArray(records) || records.length === 0) {
    return true
  }

  const active = records.filter((record) => {
    return record?.state === undefined || record?.state === null || record.state === 1
  })

  if (active.length === 0) {
    return true
  }

  const today = now.getDay()
  const todayRecords = active.filter((record) => Number(record?.dayAvailable) === today)

  if (todayRecords.length === 0) {
    return false
  }

  const current = now.getHours() * 60 + now.getMinutes()

  return todayRecords.some((record) => {
    const start = availabilityTimeToMinutes(record?.startDate)
    const end = availabilityTimeToMinutes(record?.endDate)

    // Missing/invalid bounds mean "all day".
    if (start === null || end === null) return true

    // Same-day range.
    if (start <= end) return current >= start && current <= end

    // Overnight range (e.g. 22:00 - 02:00).
    return current >= start || current <= end
  })
}

/**
 * Whether the product has an explicit weekly schedule (at least one active
 * availability record). When false the product is considered always available.
 */
export const hasAvailabilitySchedule = (
  records?: AvailabilityRecordLike[] | null
): boolean => {
  if (!Array.isArray(records)) return false
  return records.some((record) => {
    return record?.state === undefined || record?.state === null || record.state === 1
  })
}
