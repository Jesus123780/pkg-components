import { addDays, addMonths, clampDay, monthsBetween, monthWeeks, toDayKey } from '../calendarDate'

const day = (y: number, m: number, d: number): Date => new Date(y, m - 1, d)

describe('calendarDate', () => {
  it('toDayKey usa el día local e ignora la hora', () => {
    expect(toDayKey(new Date(2026, 0, 5, 23, 59, 59))).toBe('2026-01-05')
    expect(toDayKey(null)).toBe('')
    expect(toDayKey(new Date('x'))).toBe('')
  })

  it('addMonths se queda en el último día del mes, también en bisiesto y al cruzar de año', () => {
    expect(toDayKey(addMonths(day(2026, 5, 31), -3))).toBe('2026-02-28')
    expect(toDayKey(addMonths(day(2024, 5, 31), -3))).toBe('2024-02-29')
    expect(toDayKey(addMonths(day(2026, 1, 31), -2))).toBe('2025-11-30')
    expect(toDayKey(addMonths(day(2024, 2, 29), 12))).toBe('2025-02-28')
  })

  it('addDays suma días de calendario', () => {
    expect(toDayKey(addDays(day(2026, 12, 31), 1))).toBe('2027-01-01')
    // Días con cambio de hora en zonas que lo tienen.
    expect(toDayKey(addDays(day(2026, 3, 8), 1))).toBe('2026-03-09')
    expect(toDayKey(addDays(day(2026, 11, 1), 1))).toBe('2026-11-02')
  })

  it('clampDay incluye los días límite aunque traigan hora', () => {
    const min = new Date(2026, 11, 5, 12)
    const max = new Date(2026, 11, 20, 23, 59)
    expect(toDayKey(clampDay(day(2026, 12, 5), min, max))).toBe('2026-12-05')
    expect(toDayKey(clampDay(day(2026, 12, 1), min, max))).toBe('2026-12-05')
    expect(toDayKey(clampDay(day(2027, 1, 1), min, max))).toBe('2026-12-20')
  })

  it('monthsBetween cuenta meses completos', () => {
    expect(monthsBetween(day(2025, 11, 30), day(2026, 2, 1))).toBe(3)
    expect(monthsBetween(day(2026, 2, 1), day(2025, 11, 30))).toBe(-3)
  })

  it('monthWeeks cubre todo el mes con días consecutivos, en 40 años y ambos inicios de semana', () => {
    for (let index = 0; index < 480; index++) {
      const month = new Date(2000, index, 1)
      for (const start of [0, 1] as const) {
        const weeks = monthWeeks(month, start)
        const days = weeks.flat()
        expect(days[0].getDay()).toBe(start)
        const own = days.filter((item) => item.getMonth() === month.getMonth())
        expect(own).toHaveLength(new Date(2000, index + 1, 0).getDate())
        expect(new Set(days.map(toDayKey)).size).toBe(weeks.length * 7)
        // Sin semanas que solo tengan días de otro mes.
        expect(weeks.every((week) => week.some((item) => item.getMonth() === month.getMonth()))).toBe(true)
        expect(monthWeeks(month, start, true)).toHaveLength(6)
      }
    }
  })
})
