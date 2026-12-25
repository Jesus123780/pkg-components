/** Local calendar dates (no time, no time zone conversion): every helper works on year, month and day. */

/** Removes the time and keeps the local calendar day. */
export const startOfDay = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate())

export const startOfMonth = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), 1)

/** Adds calendar days; days with a time change are still one day. */
export const addDays = (date: Date, amount: number): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount)

/** Adds months and stays in the resulting month: 31 May minus 3 months is the last day of February. */
export const addMonths = (date: Date, amount: number): Date => {
  const lastDay = new Date(date.getFullYear(), date.getMonth() + amount + 1, 0).getDate()
  return new Date(date.getFullYear(), date.getMonth() + amount, Math.min(date.getDate(), lastDay))
}

/** Local day as YYYY-MM-DD; '' for a missing or invalid date. */
export const toDayKey = (date: Date | null | undefined): string => {
  if (date == null || Number.isNaN(date.getTime())) return ''
  const pad = (value: number, size = 2): string => String(value).padStart(size, '0')
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Whole months from `from` to `to`, ignoring the day. */
export const monthsBetween = (from: Date, to: Date): number =>
  (to.getFullYear() - from.getFullYear()) * 12 + to.getMonth() - from.getMonth()

/** Keeps a day inside the optional inclusive bounds. */
export const clampDay = (date: Date, min?: Date, max?: Date): Date => {
  const day = startOfDay(date)
  if (max !== undefined && day > startOfDay(max)) return startOfDay(max)
  if (min !== undefined && day < startOfDay(min)) return startOfDay(min)
  return day
}

/**
 * Weeks that cover a month, including the neighbouring days that complete them.
 *
 * @param month - Any day of the month.
 * @param weekStartsOn - 0 Sunday, 1 Monday.
 * @param fixed - Always six weeks, so the calendar keeps its height.
 */
export const monthWeeks = (month: Date, weekStartsOn: 0 | 1, fixed = false): Date[][] => {
  const first = startOfMonth(month)
  const offset = (first.getDay() - weekStartsOn + 7) % 7
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const count = fixed ? 6 : Math.ceil((offset + days) / 7)
  return Array.from({ length: count }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => addDays(first, week * 7 + day - offset)))
}
