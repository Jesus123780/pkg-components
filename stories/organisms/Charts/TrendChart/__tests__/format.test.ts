import { setNumberLocale } from '../../../../../utils/numberLocale'
import {
  computeTrendChange,
  formatTrendChange,
  normalizeTrendUnit,
  trendFormatterForUnit
, formatTrendAxisValue } from '../format'

const plain = (text: string): string => text.replace(/\s/g, ' ')

describe('trend unit formatting', () => {
  beforeEach(() => { setNumberLocale('es-CO') })

  it('treats the unit case-insensitively and ignores unknown ones', () => {
    expect(normalizeTrendUnit('MONEY')).toBe('money')
    expect(normalizeTrendUnit(' Percent ')).toBe('percent')
    expect(normalizeTrendUnit('kg')).toBe('')
    expect(normalizeTrendUnit(undefined)).toBe('')
  })

  it('formats money, counts and percentages with the global number format', () => {
    expect(plain(trendFormatterForUnit('MONEY')(1234.5))).toBe('$ 1.234,50')
    expect(trendFormatterForUnit('COUNT')(1234)).toBe('1.234')
    expect(plain(trendFormatterForUnit('PERCENT')(12.345))).toBe('12,35 %')
    setNumberLocale('en-US')
    expect(plain(trendFormatterForUnit('MONEY')(1234.5))).toBe('$1,234.50')
    expect(plain(trendFormatterForUnit('PERCENT')(12.5))).toBe('12.5 %')
  })
})

describe('computeTrendChange', () => {
  it('returns absolute and relative change with direction', () => {
    expect(computeTrendChange(150, 100)).toEqual({ abs: 50, pct: 50, direction: 'up' })
    expect(computeTrendChange(-20, 40)).toEqual({ abs: -60, pct: -150, direction: 'down' })
    expect(computeTrendChange(10, 10)).toEqual({ abs: 0, pct: 0, direction: 'flat' })
  })

  it('has no percentage without a base and no change when a figure is unknown', () => {
    expect(computeTrendChange(30, 0)).toEqual({ abs: 30, pct: null, direction: 'up' })
    expect(computeTrendChange(null, 5)).toBeNull()
    expect(computeTrendChange(5, null)).toBeNull()
  })
})

describe('formatTrendChange', () => {
  beforeEach(() => { setNumberLocale('es-CO') })

  it('prefixes the sign and reports percentages in points', () => {
    const money = trendFormatterForUnit('MONEY')
    expect(plain(formatTrendChange({ abs: 50, pct: 25, direction: 'up' }, 'MONEY', money))).toBe('+$ 50,00 (+25 %)')
    expect(plain(formatTrendChange({ abs: -5.5, pct: null, direction: 'down' }, 'PERCENT', money))).toBe('-5,5 pp')
  })
})

describe('formatTrendAxisValue', () => {
  it('writes compact Spanish figures with the currency symbol only for money', () => {
    const plain = (value: number, unit?: string): string => formatTrendAxisValue(value, unit).replace(/\u00a0/g, ' ')
    expect(plain(25000, 'money')).toBe('$ 25 mil')
    expect(plain(1500000, 'money')).toBe('$ 1,5 M')
    expect(plain(-300000, 'money')).toBe('-$ 300 mil')
    expect(plain(0, 'money')).toBe('$ 0')
    expect(plain(1200, 'count')).toBe('1,2 mil')
    expect(plain(12.5, 'percent')).toBe('12,5 %')
  })
})
