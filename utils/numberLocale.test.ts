import { numberFormat as helpersNumberFormat } from '../helpers'
import { numberFormat } from './index'
import {
  formatExactMoney, formatNumber, getCurrencySymbol, getNumberLocale, getNumberSeparators, parseLocaleNumber, setNumberCurrency, setNumberLocale
} from './numberLocale'

// Intl puede usar espacios no separables: se normalizan para comparar.
const plain = (value: unknown): string => String(value).replace(/\s/g, ' ')

describe('formato numérico global', () => {
  afterEach(() => { setNumberLocale('es-CO'); setNumberCurrency('COP') })

  it('por defecto usa es-CO e ignora valores no soportados', () => {
    expect(getNumberLocale()).toBe('es-CO')
    expect(setNumberLocale('fr-FR')).toBe('es-CO')
  })

  it('parseLocaleNumber respeta el locale y los valores crudos de API', () => {
    expect(parseLocaleNumber('1.234,56', 'es-CO')).toBe(1234.56)
    expect(parseLocaleNumber('1,234.56', 'en-US')).toBe(1234.56)
    expect(parseLocaleNumber('8000.50', 'es-CO')).toBe(8000.5)
    expect(parseLocaleNumber('8000.50', 'en-US')).toBe(8000.5)
    expect(parseLocaleNumber('14.061.843', 'es-CO')).toBe(14061843)
    expect(parseLocaleNumber('14,061,843', 'en-US')).toBe(14061843)
    expect(parseLocaleNumber(140618.43)).toBe(140618.43)
  })

  it('numberFormat (utils) cambia separadores con el locale global', () => {
    expect(plain(numberFormat(1234.56))).toBe('$ 1.234,56')
    setNumberLocale('en-US')
    expect(plain(numberFormat(1234.56))).toBe('$1,234.56')
    expect(plain(numberFormat(8000, { style: 'decimal', maximumFractionDigits: 0 }))).toBe('8,000')
  })

  it('numberFormat (helpers) cambia separadores con el locale global', () => {
    expect(helpersNumberFormat(1234.5)).toBe('1.234,50')
    setNumberLocale('en-US')
    expect(helpersNumberFormat(1234.5)).toBe('1,234.50')
  })

  it('numberFormat usa la moneda global salvo que se pase una explícita', () => {
    setNumberCurrency('USD')
    setNumberLocale('en-US')
    expect(plain(numberFormat(1234.5))).toBe('$1,234.50')
    setNumberCurrency('EUR')
    expect(plain(numberFormat(10))).toBe('€10.00')
    expect(plain(numberFormat(10, { currency: 'COP', style: 'currency', minimumFractionDigits: 0, maximumFractionDigits: 0 }))).toBe('$10')
  })

  it('formatNumber usa el locale global', () => {
    expect(formatNumber(1234567)).toBe('1.234.567')
    setNumberLocale('en-US')
    expect(formatNumber(1234567)).toBe('1,234,567')
    expect(formatNumber(Number.NaN)).toBe('')
  })

  it('formatExactMoney formatea texto y bigint sin float', () => {
    expect(plain(formatExactMoney('-12345.6'))).toBe('−$ 12.345,60')
    expect(plain(formatExactMoney(BigInt(123456)))).toBe('$ 1.234,56')
    expect(plain(formatExactMoney('8000.00', { hideZeroCents: true }))).toBe('$ 8.000')
    expect(formatExactMoney('abc')).toBe('—')
    setNumberLocale('en-US')
    setNumberCurrency('EUR')
    expect(formatExactMoney('1234.5')).toBe('€1,234.50')
    expect(getCurrencySymbol()).toBe('€')
    expect(getNumberSeparators()).toEqual({ group: ',', decimal: '.' })
  })
})
