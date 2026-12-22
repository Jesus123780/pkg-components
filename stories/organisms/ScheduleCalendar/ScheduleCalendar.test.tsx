import React, { Profiler } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'

import { ScheduleTimeGrid, type ScheduleDraft } from './ScheduleTimeGrid'
import { ScheduleLiveClock, ScheduleOpenStatus, ScheduleToolbar, useStoreOpenStatus } from './ScheduleHeader'
import { ScheduleEditor } from './ScheduleEditor'
import { clockSubscriberCount } from './scheduleClock'
import * as scheduleTime from './scheduleTime'

// jsdom no implementa PointerEvent: se emula sobre MouseEvent para conservar clientY y button.
function PointerEventPolyfill (type: string, init: PointerEventInit = {}): MouseEvent {
  const event = new MouseEvent(type, init)
  Object.defineProperty(event, 'pointerId', { value: init.pointerId ?? 1 })
  Object.defineProperty(event, 'pointerType', { value: init.pointerType ?? 'mouse' })
  return event
}
;(window as unknown as { PointerEvent: unknown }).PointerEvent = PointerEventPolyfill

const HOUR_HEIGHT = 60 // 1 px por minuto
const TZ = 'America/Bogota'
// Domingo 20/12/2026 19:42:36 en Bogotá.
const NOW = Date.UTC(2026, 11, 21, 0, 42, 36)

const schedules = [
  { schId: 'mon', schDay: 1, schHoSta: '08:00', schHoEnd: '12:30', schState: 1 },
  { schId: 'sun', schDay: 0, schHoSta: '18:00', schHoEnd: '22:00:30', schState: 1 }
]

const columnOf = (label: RegExp): HTMLElement => {
  const column = screen.getAllByRole('group').find(element => label.test(element.getAttribute('aria-label') ?? ''))
  if (column === undefined) throw new Error(`Sin columna ${String(label)}`)
  return column
}

beforeEach(() => {
  jest.useFakeTimers()
  jest.setSystemTime(NOW)
  Element.prototype.scrollTo = jest.fn()
})
afterEach(() => { jest.useRealTimers() })

type DraftMock = jest.Mock<undefined, [ScheduleDraft]>
const renderGrid = (onDraft: DraftMock = jest.fn<undefined, [ScheduleDraft]>(), extra: Partial<React.ComponentProps<typeof ScheduleTimeGrid>> = {}): DraftMock => {
  render(<ScheduleTimeGrid hourHeight={HOUR_HEIGHT} onDraft={onDraft} schedules={schedules} stepMinutes={15} timeZone={TZ} {...extra} />)
  return onDraft
}

it('marca hoy en la zona del comercio y dibuja el indicador solo en esa columna', () => {
  renderGrid()
  const indicators = screen.getAllByTestId('current-time-indicator')
  expect(indicators).toHaveLength(1)
  expect(indicators[0].closest('[data-today]')?.getAttribute('aria-label')).toMatch(/^Domingo/)
  // 19:42:36 = 70 956 s; a 1 px/min son 1182,6 px.
  expect(indicators[0].style.transform).toBe('translate3d(0, 1182.60px, 0)')
  expect(screen.getByRole('button', { name: /Domingo 20, hoy/ })).toBeInTheDocument()
})

it('bloques con posición y duración reales, sin redondear minutos ni segundos', () => {
  renderGrid()
  const monday = screen.getByRole('button', { name: /08:00 – 12:30\. Duración 4 h 30 min/ })
  expect(monday.style.top).toBe('480px')
  expect(monday.style.height).toBe('270px')
  const sunday = screen.getByRole('button', { name: /18:00:00 – 22:00:30\. Duración 4 h 30 s\. En curso/ })
  expect(sunday).toHaveAttribute('data-state', 'active')
})

it('el indicador avanza con el reloj real y la cuadrícula no se vuelve a renderizar cada segundo', () => {
  let gridRenders = 0
  render(
    <Profiler id='grid' onRender={() => { gridRenders += 1 }}>
      <ScheduleTimeGrid hourHeight={HOUR_HEIGHT} onDraft={jest.fn()} schedules={schedules} stepMinutes={15} timeZone={TZ} />
    </Profiler>
  )
  const before = gridRenders
  // summarizeDay solo se llama al renderizar los encabezados: debe quedar en cero durante los tics.
  const summarize = jest.spyOn(scheduleTime, 'summarizeDay')
  act(() => { jest.advanceTimersByTime(5010) })
  expect(summarize).not.toHaveBeenCalled()
  summarize.mockRestore()
  expect(screen.getByTestId('current-time-indicator').style.transform).toBe('translate3d(0, 1182.68px, 0)')
  // El Profiler cuenta los commits del subárbol: solo los del indicador (cada segundo) y ninguno del resto.
  expect(gridRenders - before).toBeLessThanOrEqual(6)
  expect(clockSubscriberCount()).toBeGreaterThan(0)
})

it('un temporizador atrasado no acumula desfase: usa la hora real al reanudar', () => {
  renderGrid()
  act(() => {
    jest.setSystemTime(NOW + (2 * 3600 * 1000))
    document.dispatchEvent(new Event('visibilitychange'))
  })
  // 21:42:36 => 78 156 s => 1302,6 px
  expect(screen.getByTestId('current-time-indicator').style.transform).toBe('translate3d(0, 1302.60px, 0)')
})

it('cambia de día a medianoche sin recargar', () => {
  renderGrid()
  act(() => {
    jest.setSystemTime(Date.UTC(2026, 11, 21, 5, 0, 1)) // lunes 00:00:01 en Bogotá
    jest.advanceTimersByTime(1100)
  })
  expect(screen.getByTestId('current-time-indicator').closest('[data-today]')?.getAttribute('aria-label')).toMatch(/^Lunes/)
})

it('arrastrar sobre un día vacío previsualiza y entrega el rango ajustado al intervalo', () => {
  const onDraft = renderGrid()
  const tuesday = columnOf(/^Martes/)
  fireEvent.pointerDown(tuesday, { button: 0, clientY: 8 * 60 + 5, pointerId: 1 })
  fireEvent.pointerMove(tuesday, { clientY: 12 * 60 + 50, pointerId: 1 })
  expect(screen.getByText('08:00:00 – 12:45:00')).toBeInTheDocument()
  expect(screen.getByText('Duración: 4 h 45 min')).toBeInTheDocument()
  fireEvent.pointerUp(tuesday, { clientY: 12 * 60 + 50, pointerId: 1 })
  expect(onDraft).toHaveBeenCalledWith({ day: 2, start: 8 * 3600, end: (12 * 3600) + (45 * 60), schedule: undefined, source: 'create' })
})

it('Escape cancela el arrastre sin guardar', () => {
  const onDraft = renderGrid()
  const tuesday = columnOf(/^Martes/)
  fireEvent.pointerDown(tuesday, { button: 0, clientY: 600, pointerId: 1 })
  fireEvent.pointerMove(tuesday, { clientY: 700, pointerId: 1 })
  fireEvent.keyDown(window, { key: 'Escape' })
  expect(screen.queryByText(/Duración:/)).toBeNull()
  fireEvent.pointerUp(tuesday, { clientY: 700, pointerId: 1 })
  expect(onDraft).not.toHaveBeenCalled()
})

it('mover un bloque conserva su duración', () => {
  const onDraft = renderGrid()
  const block = screen.getByRole('button', { name: /08:00 – 12:30/ })
  fireEvent.pointerDown(block, { button: 0, clientY: 500, pointerId: 1 })
  fireEvent.pointerMove(columnOf(/^Lunes/), { clientY: 560, pointerId: 1 })
  fireEvent.pointerUp(columnOf(/^Lunes/), { clientY: 560, pointerId: 1 })
  expect(onDraft).toHaveBeenCalledWith(expect.objectContaining({ day: 1, start: 9 * 3600, end: (13 * 3600) + 1800, source: 'move' }))
})

it('un clic con temblor o un arrastre que vuelve al origen no mueve el horario', () => {
  const onDraft = renderGrid()
  const block = screen.getByRole('button', { name: /08:00 – 12:30/ })
  fireEvent.pointerDown(block, { button: 0, clientY: 500, pointerId: 1 })
  fireEvent.pointerMove(columnOf(/^Lunes/), { clientY: 506, pointerId: 1 })
  fireEvent.pointerUp(columnOf(/^Lunes/), { clientY: 506, pointerId: 1 })
  expect(onDraft).toHaveBeenLastCalledWith(expect.objectContaining({ start: 8 * 3600, end: (12 * 3600) + 1800, source: 'open' }))
  fireEvent.pointerDown(block, { button: 0, clientY: 500, pointerId: 1 })
  fireEvent.pointerMove(columnOf(/^Lunes/), { clientY: 560, pointerId: 1 })
  fireEvent.pointerMove(columnOf(/^Lunes/), { clientY: 500, pointerId: 1 })
  fireEvent.pointerUp(columnOf(/^Lunes/), { clientY: 500, pointerId: 1 })
  expect(onDraft).toHaveBeenCalledTimes(2)
  expect(onDraft).toHaveBeenLastCalledWith(expect.objectContaining({ source: 'open' }))
})

it('atención 24/7: los horarios guardados quedan en pausa, nunca «En curso»', () => {
  renderGrid(undefined, { openAll: true })
  const sunday = screen.getByRole('button', { name: /18:00:00 – 22:00:30/ })
  expect(sunday).toHaveAttribute('data-suspended', 'true')
  expect(sunday.getAttribute('aria-label')).toMatch(/En pausa/)
  expect(sunday.getAttribute('aria-label')).not.toMatch(/En curso/)
  expect(screen.getAllByText('Continuo')).toHaveLength(7)
})

it('al entrar coloca la hora actual al 40 % del alto visible', () => {
  const restore = [
    Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientHeight'),
    Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollHeight')
  ]
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get: () => 600 })
  Object.defineProperty(HTMLElement.prototype, 'scrollHeight', { configurable: true, get: () => 2000 })
  try {
    renderGrid()
    const calls = (Element.prototype.scrollTo as jest.Mock).mock.calls as Array<[ScrollToOptions]>
    // 19:42:36 = 1182,6 px; 40 % de 600 px = 240 px por encima.
    expect(calls[0][0].top).toBeCloseTo(1182.6 - 240, 1)
  } finally {
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', restore[0] ?? { configurable: true, value: 0 })
    Object.defineProperty(HTMLElement.prototype, 'scrollHeight', restore[1] ?? { configurable: true, value: 0 })
  }
})

it('intervalo de ajuste: menú compacto de selección única', () => {
  const onStepChange = jest.fn()
  render(<ScheduleToolbar hourHeight={64} onHourHeightChange={jest.fn()} onNow={jest.fn()} onStepChange={onStepChange} stepMinutes={15} />)
  fireEvent.click(screen.getByRole('button', { name: 'Intervalo de ajuste: 15 minutos' }))
  expect(screen.getByRole('menuitemradio', { name: /15 minutos/ })).toHaveAttribute('aria-checked', 'true')
  fireEvent.click(screen.getByRole('menuitemradio', { name: /^5 minutos/ }))
  expect(onStepChange).toHaveBeenCalledWith(5)
  expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Escala 100 %. Restablecer' })).toBeDisabled()
})

it('redimensionar desde el borde inferior', () => {
  const onDraft = renderGrid()
  const block = screen.getByRole('button', { name: /08:00 – 12:30/ })
  const handle = block.querySelector<HTMLElement>('[data-handle="end"]') ?? block
  fireEvent.pointerDown(handle, { button: 0, clientY: 750, pointerId: 1 })
  fireEvent.pointerMove(columnOf(/^Lunes/), { clientY: 14 * 60 + 20, pointerId: 1 })
  fireEvent.pointerUp(columnOf(/^Lunes/), { clientY: 14 * 60 + 20, pointerId: 1 })
  expect(onDraft).toHaveBeenCalledWith(expect.objectContaining({ start: 8 * 3600, end: (14 * 3600) + (15 * 60), source: 'resize' }))
})

it('teclado: Enter sobre un bloque abre la edición', () => {
  const onDraft = renderGrid()
  fireEvent.click(screen.getByRole('button', { name: /08:00 – 12:30/ }), { detail: 0 })
  expect(onDraft).toHaveBeenCalledWith(expect.objectContaining({ day: 1, source: 'open' }))
})

it('solo lectura no crea horarios', () => {
  const onDraft = renderGrid(jest.fn<undefined, [ScheduleDraft]>(), { readOnly: true })
  const tuesday = columnOf(/^Martes/)
  fireEvent.pointerDown(tuesday, { button: 0, clientY: 600, pointerId: 1 })
  fireEvent.pointerUp(tuesday, { clientY: 600, pointerId: 1 })
  expect(onDraft).not.toHaveBeenCalled()
})

it('reloj y estado del comercio', () => {
  render(<><ScheduleLiveClock timeZone={TZ} /><ScheduleOpenStatus schedules={schedules} timeZone={TZ} /></>)
  const clock = screen.getByTestId('schedule-clock')
  expect(clock).toHaveAttribute('aria-label', expect.stringMatching(/^7:42:36\sp\.\s?m\.$/))
  // Jerarquía: hora y minutos, segundos y a. m./p. m. en piezas separadas.
  expect(clock.children[0]).toHaveTextContent('7:42')
  expect(clock.children[1]).toHaveTextContent(':36')
  expect(clock.children[2]).toHaveTextContent(/p\.\s?m\./)
  expect(screen.getByText('Domingo, 20 de diciembre')).toBeInTheDocument()
  expect(screen.getByText('Abierto ahora')).toBeInTheDocument()
  expect(screen.getByText('Cierra en 2 h 18 min')).toBeInTheDocument()
  act(() => { jest.advanceTimersByTime(1010) })
  expect(screen.getByTestId('schedule-clock').children[1]).toHaveTextContent(':37')
})

describe('useStoreOpenStatus (banner del comercio)', () => {
  const Probe = (props: Parameters<typeof useStoreOpenStatus>[0]): React.ReactElement => {
    const status = useStoreOpenStatus(props)
    return <output data-open={String(status.open)}>{status.text}</output>
  }
  const daily = [0, 1, 2, 3, 4, 5, 6].map(day => ({ schDay: day, schHoSta: '13:10', schHoEnd: '14:10', schState: 1 }))

  it('domingo 19:42 en Bogotá: cerrado, abre mañana con la zona del comercio', () => {
    render(<Probe schedules={daily} timeZone={TZ} />)
    expect(screen.getByRole('status')).toHaveTextContent(/^Cerrado · Abre mañana a las 1:10\sp\.\s?m\.$/)
    expect(screen.getByRole('status')).toHaveAttribute('data-open', 'false')
  })

  it('respeta días cerrados, horarios nocturnos y 24/7', () => {
    const { rerender } = render(<Probe schedules={[{ schDay: 0, schHoSta: '18:00', schHoEnd: '02:00', schState: 1 }]} timeZone={TZ} />)
    expect(screen.getByRole('status')).toHaveTextContent('Abierto ahora · Cierra en 6 h 18 min')
    rerender(<Probe schedules={[{ schDay: 0, schHoSta: '18:00', schHoEnd: '02:00', schState: 0 }]} timeZone={TZ} />)
    expect(screen.getByRole('status')).toHaveTextContent('Sin horarios')
    rerender(<Probe openAll schedules={daily} timeZone={TZ} />)
    expect(screen.getByRole('status')).toHaveTextContent('Abierto 24 horas')
    expect(screen.getByRole('status')).toHaveAttribute('data-open', 'true')
  })
})

describe('ScheduleEditor', () => {
  const base = { schedules, stepMinutes: 15, onHide: jest.fn(), show: true }

  it('previsualiza días, rango y duración; avisa del reemplazo', () => {
    render(<ScheduleEditor {...base} initial={{ days: [1, 2, 3, 4, 5], start: '08:30', end: '17:45' }} onSave={jest.fn()} />)
    expect(screen.getByRole('button', { name: 'Lunes a viernes', pressed: true })).toBeInTheDocument()
    expect(screen.getAllByText('Lunes a viernes')).toHaveLength(2)
    expect(screen.getByText('08:30 – 17:45')).toBeInTheDocument()
    expect(screen.getByText('9 horas y 15 minutos de atención')).toBeInTheDocument()
    expect(screen.getByText(/Reemplaza lunes \(08:00 – 12:30\)/)).toBeInTheDocument()
  })

  it('bloquea un conflicto con el día siguiente y no guarda', () => {
    const onSave = jest.fn()
    const week = [{ schId: 'tue', schDay: 2, schHoSta: '01:00', schHoEnd: '09:00', schState: 1 }]
    render(<ScheduleEditor {...base} initial={{ days: [1], start: '20:00', end: '02:00' }} onSave={onSave} schedules={week} />)
    expect(screen.getByRole('alert').textContent).toMatch(/termina a las 02:00 y el del martes empieza a las 01:00/)
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(onSave).not.toHaveBeenCalled()
  })

  it('24 horas se guarda como 00:00 a 24:00', () => {
    const onSave = jest.fn()
    render(<ScheduleEditor {...base} initial={{ days: [3], start: '08:00', end: '17:00' }} onSave={onSave} />)
    fireEvent.click(screen.getByLabelText('Abierto 24 horas'))
    expect(screen.getByText('24 horas de atención')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(onSave).toHaveBeenCalledWith({ days: [3], start: '00:00', end: '24:00' })
  })

  it('cruce de medianoche: 22:00 a 02:00 son 4 horas', () => {
    render(<ScheduleEditor {...base} initial={{ days: [5], start: '22:00', end: '02:00' }} onSave={jest.fn()} />)
    expect(screen.getByText(/4 horas de atención · termina al día siguiente/)).toBeInTheDocument()
  })

  it('precisión de segundos y flechas por intervalo', () => {
    const onSave = jest.fn()
    render(<ScheduleEditor {...base} initial={{ days: [3], start: '08:00:30', end: '08:01:15' }} onSave={onSave} />)
    expect(screen.getByText('45 segundos de atención')).toBeInTheDocument()
    const end = screen.getByLabelText('Hora de cierre')
    fireEvent.keyDown(end, { key: 'ArrowUp' })
    expect(screen.getByText('14 minutos y 30 segundos de atención')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(onSave).toHaveBeenCalledWith({ days: [3], start: '08:00:30', end: '08:15:00' })
  })
})
