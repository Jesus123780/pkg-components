/**
 * Lógica temporal pura de los horarios de atención semanales (recurrentes).
 *
 * Convenciones del modelo (compatibles con los registros existentes):
 * - Las horas se guardan como texto `HH:mm` o `HH:mm:ss`, hora local del comercio.
 * - El final es exclusivo: 00:00–23:59 son 23 h 59 min, no 24 h.
 * - El día completo se representa de forma explícita como 00:00–24:00.
 * - Un final menor que el inicio cruza la medianoche (22:00–02:00 son 4 h).
 * - Inicio igual a final no es un horario: el código legacy lo usa como "cerrado".
 * - Un registro con schState distinto de 1 no está activo.
 */

export const SECONDS_PER_DAY = 86_400
export const SECONDS_PER_WEEK = SECONDS_PER_DAY * 7

export interface StoreSchedule {
  schId?: string
  schDay: number
  schHoSta?: string | null
  schHoEnd?: string | null
  schState?: number | string | null
  [key: string]: unknown
}

/** Días en el orden de la cuadrícula (lunes primero), con el número de `Date#getDay()`. */
export const WEEK_DAYS = [
  { value: 1, label: 'Lunes', shortLabel: 'Lun' },
  { value: 2, label: 'Martes', shortLabel: 'Mar' },
  { value: 3, label: 'Miércoles', shortLabel: 'Mié' },
  { value: 4, label: 'Jueves', shortLabel: 'Jue' },
  { value: 5, label: 'Viernes', shortLabel: 'Vie' },
  { value: 6, label: 'Sábado', shortLabel: 'Sáb' },
  { value: 0, label: 'Domingo', shortLabel: 'Dom' }
] as const

export const dayLabel = (day: number): string => WEEK_DAYS.find(item => item.value === day)?.label ?? ''

const TIME_PATTERN = /^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap])?\.?\s*(m)?\.?$/i

/**
 * Convierte una hora a segundos desde las 00:00. Acepta `HH:mm`, `HH:mm:ss` y AM/PM.
 * `24:00` solo es válido como final (`endOfDay`) y vale 86 400.
 * @returns segundos o null si no es una hora válida
 */
export const parseTimeOfDay = (value: unknown, { endOfDay = false }: { endOfDay?: boolean } = {}): number | null => {
  if (typeof value !== 'string') return null
  const match = TIME_PATTERN.exec(value.trim())
  if (match === null) return null
  let hours = Number(match[1])
  const minutes = Number(match[2])
  const seconds = match[3] === undefined ? 0 : Number(match[3])
  const period = match[4]?.toLowerCase()
  if (minutes > 59 || seconds > 59) return null
  if (period !== undefined) {
    if (hours < 1 || hours > 12) return null
    if (period === 'a') hours = hours === 12 ? 0 : hours
    else hours = hours === 12 ? 12 : hours + 12
  }
  if (hours === 24 && minutes === 0 && seconds === 0 && period === undefined) return endOfDay ? SECONDS_PER_DAY : null
  if (hours > 23) return null
  return (hours * 3600) + (minutes * 60) + seconds
}

const pad = (value: number): string => String(value).padStart(2, '0')

/** `HH:mm` o `HH:mm:ss`. Con `seconds: 'auto'` muestra segundos solo cuando no son cero. */
export const formatTimeOfDay = (total: number, { seconds = 'auto' }: { seconds?: boolean | 'auto' } = {}): string => {
  const safe = Math.max(0, Math.min(Math.round(total), SECONDS_PER_DAY))
  const h = Math.floor(safe / 3600)
  const m = Math.floor((safe % 3600) / 60)
  const s = safe % 60
  const showSeconds = seconds === true || (seconds === 'auto' && s !== 0)
  return showSeconds ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(h)}:${pad(m)}`
}

/** Valor a persistir: `HH:mm` cuando no hay segundos, para no alterar el formato de los registros previos. */
export const toStorageTime = (total: number): string => formatTimeOfDay(total, { seconds: 'auto' })

const MERIDIEM_FORMATTERS = new Map<string, Intl.DateTimeFormat>()

/** Hora del día en 12 h según el locale (p. ej. «7:42:36 p. m.»). No depende de la zona del equipo. */
export const formatTimeOfDay12 = (total: number, { seconds = false, locale = 'es-CO' }: { seconds?: boolean, locale?: string } = {}): string => {
  if (total >= SECONDS_PER_DAY) return locale.startsWith('es') ? '12:00 a. m.' : '12:00 AM'
  const key = `${locale}|${String(seconds)}`
  let formatter = MERIDIEM_FORMATTERS.get(key)
  if (formatter === undefined) {
    formatter = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', ...(seconds ? { second: '2-digit' } : {}), hour12: true, timeZone: 'UTC' })
    MERIDIEM_FORMATTERS.set(key, formatter)
  }
  return formatter.format(new Date(Date.UTC(2000, 0, 1, 0, 0, Math.max(0, Math.round(total))))).replace(/\u202f|\u00a0/g, ' ')
}

/** Duración compacta: «4 h 15 min», «45 s», «24 h». */
export const formatDurationShort = (total: number): string => {
  const value = Math.max(0, Math.round(total))
  if (value === 0) return '0 min'
  const h = Math.floor(value / 3600)
  const m = Math.floor((value % 3600) / 60)
  const s = value % 60
  return [h > 0 ? `${h} h` : '', m > 0 ? `${m} min` : '', s > 0 ? `${s} s` : ''].filter(Boolean).join(' ')
}

const plural = (value: number, one: string, many: string): string => `${value} ${value === 1 ? one : many}`

/** Duración en texto: «9 horas y 15 minutos». */
export const formatDurationLong = (total: number): string => {
  const value = Math.max(0, Math.round(total))
  const h = Math.floor(value / 3600)
  const m = Math.floor((value % 3600) / 60)
  const s = value % 60
  const parts = [h > 0 ? plural(h, 'hora', 'horas') : '', m > 0 ? plural(m, 'minuto', 'minutos') : '', s > 0 ? plural(s, 'segundo', 'segundos') : ''].filter(Boolean)
  if (parts.length === 0) return '0 minutos'
  if (parts.length === 1) return parts[0]
  return `${parts.slice(0, -1).join(', ')} y ${parts[parts.length - 1]}`
}

export interface ScheduleRange {
  /** Segundos desde las 00:00 del día del registro. */
  start: number
  /** Final exclusivo; menor que `start` cuando cruza la medianoche; 86 400 = fin del día. */
  end: number
  duration: number
  overnight: boolean
  fullDay: boolean
}

/** Rango de un horario o null si no es válido (vacío, mal formado o inicio igual a final). */
export const resolveRange = (startText: unknown, endText: unknown): ScheduleRange | null => {
  const start = parseTimeOfDay(startText)
  const end = parseTimeOfDay(endText, { endOfDay: true })
  if (start === null || end === null) return null
  if (end === start) return null
  if (end > start) return { start, end, duration: end - start, overnight: false, fullDay: start === 0 && end === SECONDS_PER_DAY }
  if (end === 0) return { start, end: SECONDS_PER_DAY, duration: SECONDS_PER_DAY - start, overnight: false, fullDay: start === 0 }
  return { start, end, duration: SECONDS_PER_DAY - start + end, overnight: true, fullDay: false }
}

export const isActiveSchedule = (schedule: StoreSchedule | null | undefined): boolean => {
  if (schedule == null) return false
  const day = Number(schedule.schDay)
  if (!Number.isInteger(day) || day < 0 || day > 6) return false
  return schedule.schState === undefined || schedule.schState === null || Number(schedule.schState) === 1
}

export type RangeError = 'missing-start' | 'missing-end' | 'invalid-start' | 'invalid-end' | 'same-time'

export const RANGE_ERROR_MESSAGES: Record<RangeError, string> = {
  'missing-start': 'Indica la hora de apertura.',
  'missing-end': 'Indica la hora de cierre.',
  'invalid-start': 'La hora de apertura no es válida.',
  'invalid-end': 'La hora de cierre no es válida.',
  'same-time': 'La apertura y el cierre no pueden ser iguales. Para atender todo el día usa 00:00 a 24:00.'
}

export const validateRange = (startText: string, endText: string): { range: ScheduleRange | null, error: RangeError | null } => {
  if (startText.trim() === '') return { range: null, error: 'missing-start' }
  if (endText.trim() === '') return { range: null, error: 'missing-end' }
  if (parseTimeOfDay(startText) === null) return { range: null, error: 'invalid-start' }
  if (parseTimeOfDay(endText, { endOfDay: true }) === null) return { range: null, error: 'invalid-end' }
  const range = resolveRange(startText, endText)
  return range === null ? { range: null, error: 'same-time' } : { range, error: null }
}

export interface ScheduleSegment {
  day: number
  /** Segundos dentro del día de la columna. */
  start: number
  end: number
  schedule: StoreSchedule
  range: ScheduleRange
  continuesFromPrevious: boolean
  continuesNext: boolean
}

export type SegmentsByDay = Record<number, ScheduleSegment[]>

const emptyWeek = (): SegmentsByDay => ({ 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] })

/**
 * Segmentos visibles por columna. Un horario nocturno (22:00–02:00 del lunes) se dibuja como
 * lunes 22:00–24:00 y martes 00:00–02:00; ambos apuntan al mismo registro.
 */
export const buildSegments = (schedules: StoreSchedule[] = []): SegmentsByDay => {
  const result = emptyWeek()
  schedules.forEach(schedule => {
    if (!isActiveSchedule(schedule)) return
    const range = resolveRange(schedule.schHoSta, schedule.schHoEnd)
    if (range === null) return
    const day = Number(schedule.schDay)
    if (!range.overnight) {
      result[day].push({ day, start: range.start, end: range.end, schedule, range, continuesFromPrevious: false, continuesNext: false })
      return
    }
    const nextDay = (day + 1) % 7
    result[day].push({ day, start: range.start, end: SECONDS_PER_DAY, schedule, range, continuesFromPrevious: false, continuesNext: true })
    result[nextDay].push({ day: nextDay, start: 0, end: range.end, schedule, range, continuesFromPrevious: true, continuesNext: false })
  })
  Object.values(result).forEach(list => list.sort((a, b) => a.start - b.start))
  return result
}

export interface DaySummary {
  /** Tiempo abierto dentro del día de la columna, sin contar dos veces los solapes. */
  totalSeconds: number
  fullDay: boolean
  segments: number
}

export const summarizeDay = (segments: ScheduleSegment[] = []): DaySummary => {
  const sorted = [...segments].sort((a, b) => a.start - b.start)
  let total = 0
  let cursorStart = -1
  let cursorEnd = -1
  sorted.forEach(segment => {
    if (segment.start > cursorEnd) {
      if (cursorEnd > cursorStart) total += cursorEnd - cursorStart
      cursorStart = segment.start
      cursorEnd = segment.end
    } else cursorEnd = Math.max(cursorEnd, segment.end)
  })
  if (cursorEnd > cursorStart) total += cursorEnd - cursorStart
  return { totalSeconds: total, fullDay: total >= SECONDS_PER_DAY, segments: sorted.length }
}

export interface ScheduleConflict {
  day: number
  /** Día del registro que invade a `day`. */
  otherDay: number
  start: number
  end: number
  message: string
}

/**
 * Solapes entre horarios de distintos registros. Con un registro por día solo ocurren cuando un
 * horario nocturno invade la mañana del día siguiente (lunes 22:00–03:00 y martes desde 02:00).
 */
export const findConflicts = (schedules: StoreSchedule[] = []): ScheduleConflict[] => {
  const byDay = buildSegments(schedules)
  const conflicts: ScheduleConflict[] = []
  Object.values(byDay).forEach(segments => {
    for (let i = 0; i < segments.length; i++) {
      for (let j = i + 1; j < segments.length; j++) {
        const a = segments[i]
        const b = segments[j]
        if (a.schedule === b.schedule) continue
        const start = Math.max(a.start, b.start)
        const end = Math.min(a.end, b.end)
        if (end <= start) continue
        const spill = a.continuesFromPrevious ? a : b.continuesFromPrevious ? b : a
        const owner = spill === a ? b : a
        const otherDay = Number(spill.schedule.schDay)
        conflicts.push({
          day: owner.day,
          otherDay,
          start,
          end,
          message: `El horario del ${dayLabel(otherDay).toLowerCase()} termina a las ${formatTimeOfDay(spill.range.end)} y el del ${dayLabel(owner.day).toLowerCase()} empieza a las ${formatTimeOfDay(owner.start)}.`
        })
      }
    }
  })
  return conflicts
}

/** Reemplaza (o agrega) el horario de los días indicados para validar un borrador contra la semana. */
export const withDraft = (schedules: StoreSchedule[], days: number[], startText: string, endText: string): StoreSchedule[] => {
  const kept = schedules.filter(schedule => !days.includes(Number(schedule.schDay)))
  return [...kept, ...days.map(day => ({ schId: `draft-${day}`, schDay: day, schHoSta: startText, schHoEnd: endText, schState: 1 }))]
}

export interface ZonedNow {
  /** 0 = domingo. */
  weekday: number
  secondsOfDay: number
  year: number
  month: number
  day: number
  /** Clave del día local, cambia a medianoche. */
  dayKey: string
}

const ZONE_FORMATTERS = new Map<string, Intl.DateTimeFormat>()
const WEEKDAY_INDEX: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }

const zoneFormatter = (timeZone: string): Intl.DateTimeFormat => {
  let formatter = ZONE_FORMATTERS.get(timeZone)
  if (formatter === undefined) {
    try {
      formatter = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', weekday: 'short', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
    } catch {
      formatter = new Intl.DateTimeFormat('en-US', { hourCycle: 'h23', weekday: 'short', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
    }
    ZONE_FORMATTERS.set(timeZone, formatter)
  }
  return formatter
}

/** Fecha y hora locales del comercio para un instante; se recalcula desde el reloj real en cada lectura. */
export const getZonedNow = (instant: number | Date, timeZone: string): ZonedNow => {
  const parts: Record<string, string> = {}
  zoneFormatter(timeZone).formatToParts(new Date(instant)).forEach(part => { parts[part.type] = part.value })
  const hour = Number(parts.hour) % 24
  const year = Number(parts.year)
  const month = Number(parts.month)
  const day = Number(parts.day)
  return {
    weekday: WEEKDAY_INDEX[parts.weekday] ?? 0,
    secondsOfDay: (hour * 3600) + (Number(parts.minute) * 60) + Number(parts.second),
    year,
    month,
    day,
    dayKey: `${year}-${pad(month)}-${pad(day)}`
  }
}

/** Día del mes de cada columna en la semana actual (lunes a domingo) que contiene a `now`. */
export const weekDates = (now: Pick<ZonedNow, 'weekday' | 'year' | 'month' | 'day'>): Record<number, number> => {
  const todayIndex = (now.weekday + 6) % 7
  const result: Record<number, number> = {}
  WEEK_DAYS.forEach((item, index) => {
    result[item.value] = new Date(Date.UTC(now.year, now.month - 1, now.day + index - todayIndex)).getUTCDate()
  })
  return result
}

export interface ClockParts {
  /** Hora y minutos sin segundos («7:43»). */
  hoursMinutes: string
  /** Segundos con dos dígitos («05»). */
  seconds: string
  /** Indicador a. m. / p. m. según el idioma («p. m.»); vacío en formatos de 24 horas. */
  meridiem: string
}

const CLOCK_FORMATTERS = new Map<string, Intl.DateTimeFormat>()

/** Partes del reloj para darles distinta jerarquía tipográfica sin recomponer el texto a mano. */
export const clockParts = (total: number, locale = 'es-CO'): ClockParts => {
  let formatter = CLOCK_FORMATTERS.get(locale)
  if (formatter === undefined) {
    formatter = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true, timeZone: 'UTC' })
    CLOCK_FORMATTERS.set(locale, formatter)
  }
  const parts = formatter.formatToParts(new Date(Date.UTC(2000, 0, 1, 0, 0, Math.max(0, Math.round(total) % SECONDS_PER_DAY))))
  const pick = (type: Intl.DateTimeFormatPartTypes): string => parts.find(part => part.type === type)?.value ?? ''
  return {
    hoursMinutes: `${pick('hour')}:${pick('minute')}`,
    seconds: pick('second'),
    meridiem: pick('dayPeriod').replace(/\u202f|\u00a0/g, ' ').trim()
  }
}

const PERIOD_FORMATTERS = new Map<string, Intl.DateTimeFormat>()
const periodFormatter = (locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat => {
  const key = `${locale}|${JSON.stringify(options)}`
  let formatter = PERIOD_FORMATTERS.get(key)
  if (formatter === undefined) {
    formatter = new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' })
    PERIOD_FORMATTERS.set(key, formatter)
  }
  return formatter
}

/** Semana visible (lunes a domingo) del día local: «14 – 20 de diciembre de 2026», «28 dic – 3 ene 2027». */
export const formatWeekPeriod = (now: Pick<ZonedNow, 'weekday' | 'year' | 'month' | 'day'>, locale = 'es-CO'): string => {
  const offset = (now.weekday + 6) % 7
  const monday = new Date(Date.UTC(now.year, now.month - 1, now.day - offset))
  const sunday = new Date(Date.UTC(now.year, now.month - 1, now.day - offset + 6))
  if (monday.getUTCMonth() === sunday.getUTCMonth()) {
    return `${monday.getUTCDate()} – ${periodFormatter(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(sunday)}`
  }
  const sameYear = monday.getUTCFullYear() === sunday.getUTCFullYear()
  const short = periodFormatter(locale, { day: 'numeric', month: 'short' })
  const shortYear = periodFormatter(locale, { day: 'numeric', month: 'short', year: 'numeric' })
  return `${(sameYear ? short : shortYear).format(monday)} – ${shortYear.format(sunday)}`.replace(/\./g, '')
}

export type SegmentState = 'active' | 'upcoming' | 'finished' | 'scheduled'

/** Estado temporal de un segmento respecto al momento actual; solo los de hoy cambian de estado. */
export const segmentState = (segment: Pick<ScheduleSegment, 'day' | 'start' | 'end'>, now: Pick<ZonedNow, 'weekday' | 'secondsOfDay'>): SegmentState => {
  if (segment.day !== now.weekday) return 'scheduled'
  if (now.secondsOfDay < segment.start) return 'upcoming'
  if (now.secondsOfDay >= segment.end) return 'finished'
  return 'active'
}

export type OpenStatus =
  | { kind: 'always' }
  | { kind: 'none' }
  | { kind: 'open', closesIn: number, closesAt: { weekday: number, seconds: number } }
  | { kind: 'closed', opensIn: number, opensAt: { weekday: number, seconds: number } }

interface WeekInterval { start: number, end: number }

const weekIntervals = (schedules: StoreSchedule[]): WeekInterval[] => {
  const intervals: WeekInterval[] = []
  schedules.forEach(schedule => {
    if (!isActiveSchedule(schedule)) return
    const range = resolveRange(schedule.schHoSta, schedule.schHoEnd)
    if (range === null) return
    const start = (Number(schedule.schDay) * SECONDS_PER_DAY) + range.start
    intervals.push({ start, end: start + range.duration })
  })
  // Tres semanas contiguas para resolver los cruces de domingo a lunes sin casos especiales.
  const tiled = [-1, 0, 1].flatMap(week => intervals.map(item => ({ start: item.start + (week * SECONDS_PER_WEEK), end: item.end + (week * SECONDS_PER_WEEK) })))
  tiled.sort((a, b) => a.start - b.start)
  const merged: WeekInterval[] = []
  tiled.forEach(item => {
    const last = merged[merged.length - 1]
    if (last !== undefined && item.start <= last.end) last.end = Math.max(last.end, item.end)
    else merged.push({ ...item })
  })
  return merged
}

const toWeekPoint = (absolute: number): { weekday: number, seconds: number } => {
  const normalized = ((absolute % SECONDS_PER_WEEK) + SECONDS_PER_WEEK) % SECONDS_PER_WEEK
  return { weekday: Math.floor(normalized / SECONDS_PER_DAY), seconds: normalized % SECONDS_PER_DAY }
}

/**
 * Estado de atención en el momento `now` (hora local del comercio). `openAll` es la marca del
 * comercio «abierto todos los días», que prevalece sobre los horarios como en el resto del sistema.
 */
export const getOpenStatus = (schedules: StoreSchedule[], now: Pick<ZonedNow, 'weekday' | 'secondsOfDay'>, { openAll = false }: { openAll?: boolean } = {}): OpenStatus => {
  if (openAll) return { kind: 'always' }
  const merged = weekIntervals(schedules)
  if (merged.length === 0) return { kind: 'none' }
  const point = (now.weekday * SECONDS_PER_DAY) + now.secondsOfDay
  const current = merged.find(item => item.start <= point && point < item.end)
  if (current !== undefined) {
    if (current.end - current.start >= SECONDS_PER_WEEK * 2) return { kind: 'always' }
    return { kind: 'open', closesIn: current.end - point, closesAt: toWeekPoint(current.end) }
  }
  const next = merged.find(item => item.start > point)
  if (next === undefined) return { kind: 'none' }
  return { kind: 'closed', opensIn: next.start - point, opensAt: toWeekPoint(next.start) }
}

/** «hoy», «mañana» o «el lunes» respecto al día actual. */
export const relativeDayLabel = (weekday: number, today: number): string => {
  if (weekday === today) return 'hoy'
  if (weekday === (today + 1) % 7) return 'mañana'
  return `el ${dayLabel(weekday).toLowerCase()}`
}

export const snapSeconds = (value: number, step: number, { min = 0, max = SECONDS_PER_DAY }: { min?: number, max?: number } = {}): number => {
  const snapped = step > 1 ? Math.round(value / step) * step : Math.round(value)
  return Math.max(min, Math.min(max, snapped))
}

/** Sugerencias para el selector de hora según el intervalo (en minutos). */
export const timeSuggestions = (stepMinutes: number, { endOfDay = false }: { endOfDay?: boolean } = {}): string[] => {
  const step = Math.max(1, stepMinutes) * 60
  const list: string[] = []
  for (let value = 0; value < SECONDS_PER_DAY; value += step) list.push(formatTimeOfDay(value, { seconds: false }))
  if (endOfDay) list.push('24:00')
  return list
}
