import {
  SECONDS_PER_DAY,
  clockParts,
  formatWeekPeriod,
  buildSegments,
  findConflicts,
  formatDurationLong,
  formatDurationShort,
  formatTimeOfDay,
  formatTimeOfDay12,
  getOpenStatus,
  getZonedNow,
  parseTimeOfDay,
  resolveRange,
  segmentState,
  snapSeconds,
  summarizeDay,
  toStorageTime,
  validateRange,
  weekDates,
  withDraft,
  type StoreSchedule
} from './scheduleTime'

const sch = (day: number, start: string, end: string, state = 1): StoreSchedule => ({ schId: `s${day}`, schDay: day, schHoSta: start, schHoEnd: end, schState: state })

describe('parseTimeOfDay', () => {
  it('acepta horas, minutos y segundos', () => {
    expect(parseTimeOfDay('08:00')).toBe(8 * 3600)
    expect(parseTimeOfDay('13:45:30')).toBe((13 * 3600) + (45 * 60) + 30)
    expect(parseTimeOfDay('7:05 PM')).toBe((19 * 3600) + 300)
    expect(parseTimeOfDay('12:00 a. m.')).toBe(0)
  })
  it('24:00 solo como final', () => {
    expect(parseTimeOfDay('24:00')).toBeNull()
    expect(parseTimeOfDay('24:00', { endOfDay: true })).toBe(SECONDS_PER_DAY)
    expect(parseTimeOfDay('24:00:01', { endOfDay: true })).toBeNull()
  })
  it('rechaza valores inválidos', () => {
    ['', '25:00', '08:60', '08:00:60', 'abc', '13:00 PM'].forEach(value => expect(parseTimeOfDay(value)).toBeNull())
    expect(parseTimeOfDay(null)).toBeNull()
  })
})

describe('duración de rangos (final exclusivo)', () => {
  const duration = (a: string, b: string): number | undefined => resolveRange(a, b)?.duration
  it('casos del modelo', () => {
    expect(duration('08:00', '12:30')).toBe((4 * 3600) + 1800)
    expect(duration('08:15', '08:45')).toBe(1800)
    expect(duration('08:00:30', '08:01:15')).toBe(45)
    expect(duration('22:00', '02:00')).toBe(4 * 3600)
    expect(duration('00:00', '24:00')).toBe(SECONDS_PER_DAY)
    expect(duration('13:45:30', '18:15:45')).toBe((4 * 3600) + (30 * 60) + 15)
  })
  it('00:00–23:59 son 23 h 59 min, no 23 h', () => {
    const range = resolveRange('00:00', '23:59')
    expect(range?.duration).toBe((23 * 3600) + (59 * 60))
    expect(formatDurationShort(range?.duration ?? 0)).toBe('23 h 59 min')
    expect(range?.fullDay).toBe(false)
  })
  it('inicio igual a final no es horario (convención legacy de cerrado)', () => {
    expect(resolveRange('00:00', '00:00')).toBeNull()
    expect(validateRange('08:00', '08:00').error).toBe('same-time')
  })
  it('final 00:00 equivale al fin del día sin cruzar', () => {
    expect(resolveRange('22:00', '00:00')).toMatchObject({ duration: 7200, overnight: false, end: SECONDS_PER_DAY })
  })
})

describe('formatos', () => {
  it('duraciones', () => {
    expect(formatDurationShort(45)).toBe('45 s')
    expect(formatDurationShort((4 * 3600) + (15 * 60))).toBe('4 h 15 min')
    expect(formatDurationLong((9 * 3600) + (15 * 60))).toBe('9 horas y 15 minutos')
    expect(formatDurationLong(3600 + 60 + 1)).toBe('1 hora, 1 minuto y 1 segundo')
  })
  it('almacenamiento conserva HH:mm cuando no hay segundos', () => {
    expect(toStorageTime(8 * 3600)).toBe('08:00')
    expect(toStorageTime((8 * 3600) + 30)).toBe('08:00:30')
    expect(toStorageTime(SECONDS_PER_DAY)).toBe('24:00')
    expect(formatTimeOfDay(61, { seconds: true })).toBe('00:01:01')
  })
  it('12 h independiente de la zona del equipo', () => {
    expect(formatTimeOfDay12((19 * 3600) + (42 * 60) + 36, { seconds: true })).toMatch(/^7:42:36\sp\.\s?m\.$/)
  })
})

describe('segmentos y conflictos', () => {
  it('un horario nocturno se divide entre dos días', () => {
    const segments = buildSegments([sch(1, '22:00', '02:00')])
    expect(segments[1]).toHaveLength(1)
    expect(segments[1][0]).toMatchObject({ start: 22 * 3600, end: SECONDS_PER_DAY, continuesNext: true })
    expect(segments[2][0]).toMatchObject({ start: 0, end: 2 * 3600, continuesFromPrevious: true })
  })
  it('domingo nocturno continúa el lunes', () => {
    expect(buildSegments([sch(0, '23:00', '01:00')])[1][0]).toMatchObject({ start: 0, end: 3600 })
  })
  it('ignora inactivos e inválidos', () => {
    const segments = buildSegments([sch(1, '08:00', '17:00', 0), sch(2, '', ''), sch(3, '00:00', '00:00')])
    expect([1, 2, 3].every(day => segments[day].length === 0)).toBe(true)
  })
  it('resumen del día une solapes y reconoce 24 h', () => {
    expect(summarizeDay(buildSegments([sch(1, '00:00', '24:00')])[1])).toMatchObject({ totalSeconds: SECONDS_PER_DAY, fullDay: true })
    expect(summarizeDay(buildSegments([sch(1, '00:00', '23:59')])[1]).fullDay).toBe(false)
  })
  it('detecta un nocturno que invade la mañana siguiente', () => {
    const conflicts = findConflicts([sch(1, '22:00', '03:00'), sch(2, '02:00', '10:00')])
    expect(conflicts).toHaveLength(1)
    expect(conflicts[0]).toMatchObject({ day: 2, otherDay: 1, start: 7200, end: 10800 })
    expect(findConflicts([sch(1, '22:00', '02:00'), sch(2, '02:00', '10:00')])).toHaveLength(0)
  })
  it('valida un borrador reemplazando el día', () => {
    const week = [sch(1, '08:00', '17:00'), sch(2, '01:00', '09:00')]
    expect(findConflicts(withDraft(week, [1], '20:00', '02:00'))).toHaveLength(1)
    expect(findConflicts(withDraft(week, [1], '20:00', '24:00'))).toHaveLength(0)
  })
})

describe('tiempo del comercio', () => {
  // 2026-12-20 19:42:36 en Bogotá (UTC-5) = 2026-12-21 00:42:36 UTC: el día del equipo en UTC sería lunes.
  const instant = Date.UTC(2026, 11, 21, 0, 42, 36)
  it('usa la zona configurada, no la del equipo', () => {
    const zoned = getZonedNow(instant, 'America/Bogota')
    expect(zoned).toMatchObject({ weekday: 0, dayKey: '2026-12-20', secondsOfDay: (19 * 3600) + (42 * 60) + 36 })
    expect(getZonedNow(instant, 'UTC').weekday).toBe(1)
  })
  it('fechas de la semana (lunes a domingo) cruzando mes y año', () => {
    const dates = weekDates({ weekday: 4, year: 2026, month: 12, day: 31 })
    expect(dates[1]).toBe(28)
    expect(dates[0]).toBe(3)
  })
  it('estado de cada franja respecto a la hora actual', () => {
    const segment = { day: 1, start: 8 * 3600, end: 12 * 3600 }
    expect(segmentState(segment, { weekday: 1, secondsOfDay: 7 * 3600 })).toBe('upcoming')
    expect(segmentState(segment, { weekday: 1, secondsOfDay: 9 * 3600 })).toBe('active')
    expect(segmentState(segment, { weekday: 1, secondsOfDay: 12 * 3600 })).toBe('finished')
    expect(segmentState(segment, { weekday: 2, secondsOfDay: 9 * 3600 })).toBe('scheduled')
  })
})

describe('getOpenStatus', () => {
  const week = [sch(1, '08:00', '17:30'), sch(2, '08:00', '17:30'), sch(5, '22:00', '02:00')]
  it('abierto: cuánto falta para cerrar', () => {
    expect(getOpenStatus(week, { weekday: 1, secondsOfDay: (14 * 3600) + (55 * 60) })).toMatchObject({ kind: 'open', closesIn: (2 * 3600) + (35 * 60) })
  })
  it('cerrado: próxima apertura', () => {
    expect(getOpenStatus(week, { weekday: 1, secondsOfDay: 20 * 3600 })).toMatchObject({ kind: 'closed', opensAt: { weekday: 2, seconds: 8 * 3600 } })
  })
  it('nocturno abierto después de medianoche y vuelta de semana', () => {
    expect(getOpenStatus(week, { weekday: 6, secondsOfDay: 3600 })).toMatchObject({ kind: 'open', closesIn: 3600 })
    expect(getOpenStatus(week, { weekday: 0, secondsOfDay: 3600 })).toMatchObject({ kind: 'closed', opensAt: { weekday: 1, seconds: 8 * 3600 } })
  })
  it('24/7 y marca abierto todos los días', () => {
    const all = [0, 1, 2, 3, 4, 5, 6].map(day => sch(day, '00:00', '24:00'))
    expect(getOpenStatus(all, { weekday: 3, secondsOfDay: 0 }).kind).toBe('always')
    expect(getOpenStatus([], { weekday: 3, secondsOfDay: 0 }, { openAll: true }).kind).toBe('always')
    expect(getOpenStatus([], { weekday: 3, secondsOfDay: 0 }).kind).toBe('none')
  })
  it('00:00–23:59 diario deja un minuto cerrado', () => {
    const legacy = [0, 1, 2, 3, 4, 5, 6].map(day => sch(day, '00:00', '23:59'))
    expect(getOpenStatus(legacy, { weekday: 3, secondsOfDay: (23 * 3600) + (59 * 60) + 30 })).toMatchObject({ kind: 'closed', opensIn: 30 })
  })
})

it('snapSeconds ajusta al intervalo con límites', () => {
  expect(snapSeconds(8 * 3600 + 400, 900)).toBe(8 * 3600 + 0)
  expect(snapSeconds(8 * 3600 + 500, 900)).toBe(8 * 3600 + 900)
  expect(snapSeconds(SECONDS_PER_DAY + 10, 900)).toBe(SECONDS_PER_DAY)
})

describe('reloj y semana', () => {
  it('separa hora, segundos y a. m./p. m.', () => {
    expect(clockParts((19 * 3600) + (43 * 60) + 5)).toEqual({ hoursMinutes: '7:43', seconds: '05', meridiem: 'p. m.' })
    expect(clockParts(0).hoursMinutes).toBe('12:00')
  })
  it('periodo de la semana visible, también entre meses y años', () => {
    expect(formatWeekPeriod({ weekday: 0, year: 2026, month: 12, day: 20 })).toBe('14 – 20 de diciembre de 2026')
    expect(formatWeekPeriod({ weekday: 1, year: 2026, month: 11, day: 30 })).toBe('30 de nov – 6 de dic de 2026')
    expect(formatWeekPeriod({ weekday: 3, year: 2026, month: 12, day: 30 })).toBe('28 de dic de 2026 – 3 de ene de 2027')
  })
})
