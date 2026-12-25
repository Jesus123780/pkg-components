import { act, fireEvent, render, screen, within } from '@testing-library/react'
import React, { useState } from 'react'

import { toDayKey } from '../../../utils/calendarDate'
import { Calendar, type CalendarRange } from './index'

const day = (y: number, m: number, d: number): Date => new Date(y, m - 1, d)
const button = (name: string): HTMLElement => screen.getByRole('button', { name })
const press = (key: string, extra = {}): void => { fireEvent.keyDown(document.activeElement ?? document.body, { key, ...extra }) }
const focused = (): string | undefined => (document.activeElement as HTMLElement).dataset.day
const tabStops = (container: HTMLElement): Array<string | undefined> =>
  Array.from(container.querySelectorAll<HTMLElement>('[data-day][tabindex="0"]:not(:disabled)')).map((item) => item.dataset.day)

const RangeHost = ({ initial, onPick, ...rest }: {
  initial: CalendarRange | null
  onPick: (value: string) => void
  minDate?: Date
  maxDate?: Date
  months?: 1 | 2
}): React.ReactElement => {
  const [value, setValue] = useState(initial)
  return (
    <>
      <button onClick={() => { setValue({ startDate: day(2026, 3, 1), endDate: day(2026, 3, 4) }) }} type='button'>preset</button>
      <Calendar {...rest} mode='range' value={value} onChange={(range) => {
        onPick(`${toDayKey(range.startDate)}/${toDayKey(range.endDate)}`)
        setValue(range)
      }} />
    </>
  )
}

describe('Calendar de un día', () => {
  it('entrega el día local a las 00:00 y marca el elegido', () => {
    const onChange = jest.fn()
    render(<Calendar onChange={onChange} value={new Date(2026, 11, 18, 12)} />)
    expect(button('18 de diciembre de 2026')).toHaveAttribute('data-selected')
    fireEvent.click(button('9 de diciembre de 2026'))
    expect(onChange).toHaveBeenCalledWith(day(2026, 12, 9))
  })

  it('la semana empieza en lunes en español y en domingo en inglés', () => {
    const { rerender } = render(<Calendar onChange={jest.fn()} value={day(2026, 12, 18)} />)
    expect(screen.getAllByRole('columnheader')[0]).toHaveAccessibleName('lunes')
    rerender(<Calendar locale='en-US' onChange={jest.fn()} value={day(2026, 12, 18)} />)
    expect(screen.getAllByRole('columnheader')[0]).toHaveAccessibleName('Sunday')
  })

  it('no deja elegir ni navegar fuera de los límites', () => {
    const onChange = jest.fn()
    render(<Calendar maxDate={new Date(2026, 11, 20, 23, 59)} minDate={new Date(2026, 10, 25, 12)} onChange={onChange} value={day(2026, 12, 18)} />)
    expect(button('20 de diciembre de 2026')).toBeEnabled()
    expect(button('21 de diciembre de 2026')).toBeDisabled()
    expect(button('Mes siguiente')).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(button('Mes siguiente'))
    expect(screen.getByRole('grid', { name: 'Diciembre 2026' })).toBeInTheDocument()
    act(() => { button('Mes anterior').focus() })
    fireEvent.click(button('Mes anterior'))
    expect(button('24 de noviembre de 2026')).toBeDisabled()
    expect(button('25 de noviembre de 2026')).toBeEnabled()
    expect(button('Mes anterior')).toHaveAttribute('aria-disabled', 'true')
    expect(button('Mes anterior')).toHaveFocus()
    fireEvent.click(button('Mes anterior'))
    expect(screen.getByRole('grid', { name: 'Noviembre 2026' })).toBeInTheDocument()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('abre en un mes permitido cuando hoy queda fuera', () => {
    render(<Calendar maxDate={day(2020, 2, 10)} onChange={jest.fn()} value={null} />)
    expect(button('10 de febrero de 2020')).toBeEnabled()
  })

  it('salta a otro mes y año desde el encabezado', () => {
    render(<Calendar maxDate={day(2026, 12, 20)} onChange={jest.fn()} value={day(2026, 12, 18)} />)
    fireEvent.click(button('Cambiar año: 2026'))
    fireEvent.click(button('Mes anterior'))
    fireEvent.click(button('2024'))
    fireEvent.click(button('Cambiar mes: diciembre'))
    expect(button('Diciembre')).toHaveFocus()
    fireEvent.click(button('Febrero'))
    expect(button('29 de febrero de 2024')).toBeInTheDocument()
    expect(button('Cambiar mes: febrero')).toHaveFocus()
  })

  it('se recorre con el teclado, respeta los límites y deja un solo día en la tabulación', () => {
    const { container } = render(<Calendar maxDate={day(2026, 12, 20)} onChange={jest.fn()} value={day(2026, 12, 1)} />)
    act(() => { button('1 de diciembre de 2026').focus() })
    press('ArrowLeft')
    expect(focused()).toBe('2026-11-30')
    press('PageUp', { shiftKey: true })
    expect(focused()).toBe('2025-11-30')
    press('PageDown', { shiftKey: true })
    press('ArrowDown')
    expect(focused()).toBe('2026-12-07')
    press('End')
    expect(focused()).toBe('2026-12-13')
    press('PageDown')
    expect(focused()).toBe('2026-12-20')
    expect(container.querySelectorAll('[data-day][tabindex="0"]')).toHaveLength(1)
  })

  it('al cambiar de mes con los botones sigue habiendo un día alcanzable con Tab', () => {
    const { container } = render(<Calendar onChange={jest.fn()} value={day(2026, 12, 18)} />)
    fireEvent.click(button('Mes anterior'))
    expect(container.querySelectorAll('[data-day][tabindex="0"]')).toHaveLength(1)
  })
})

describe('Calendar de rango', () => {
  it('el primer clic deja un día y el segundo completa el rango, en cualquier orden', () => {
    const onPick = jest.fn()
    render(<RangeHost initial={{ startDate: day(2026, 12, 1), endDate: day(2026, 12, 20) }} onPick={onPick} />)
    fireEvent.click(button('15 de diciembre de 2026'))
    fireEvent.mouseEnter(button('10 de diciembre de 2026'))
    expect(button('12 de diciembre de 2026')).toHaveAttribute('data-preview')
    fireEvent.click(button('10 de diciembre de 2026'))
    fireEvent.click(button('3 de diciembre de 2026'))
    expect(onPick.mock.calls.flat()).toEqual(['2026-12-15/2026-12-15', '2026-12-10/2026-12-15', '2026-12-03/2026-12-03'])
  })

  it('un cambio externo a mitad de la selección la reinicia y se muestra', () => {
    const onPick = jest.fn()
    render(<RangeHost initial={{ startDate: day(2026, 12, 1), endDate: day(2026, 12, 2) }} onPick={onPick} />)
    fireEvent.click(button('15 de diciembre de 2026'))
    fireEvent.click(button('preset'))
    fireEvent.click(button('20 de marzo de 2026'))
    expect(onPick).toHaveBeenLastCalledWith('2026-03-20/2026-03-20')
  })

  it('arrastrar con el ratón elige el rango completo', () => {
    const onPick = jest.fn()
    render(<RangeHost initial={null} maxDate={day(2026, 12, 20)} onPick={onPick} />)
    fireEvent.mouseDown(button('4 de diciembre de 2026'))
    fireEvent.mouseEnter(button('9 de diciembre de 2026'), { buttons: 1 })
    fireEvent.mouseUp(button('9 de diciembre de 2026'))
    expect(onPick.mock.calls).toEqual([['2026-12-04/2026-12-09']])
  })

  it.each([
    ['un día deshabilitado', 21, '21'],
    ['un día de otro mes', 0, '30']
  ])('soltar el arrastre sobre %s lo cancela sin dejar el contorno', (_, index, text) => {
    const onPick = jest.fn()
    const { container } = render(<RangeHost initial={null} maxDate={day(2026, 12, 20)} onPick={onPick} />)
    fireEvent.mouseDown(button('4 de diciembre de 2026'))
    fireEvent.mouseEnter(button('9 de diciembre de 2026'), { buttons: 1 })
    expect(container.querySelectorAll('[data-preview]')).toHaveLength(6)
    const cell = screen.getAllByRole('gridcell')[index]
    expect(cell).toHaveTextContent(text)
    fireEvent.mouseUp(cell)
    expect(container.querySelectorAll('[data-preview]')).toHaveLength(0)
    expect(onPick).not.toHaveBeenCalled()
  })

  it('un rango externo que empieza antes de lo visible deja un día alcanzable con Tab', () => {
    const range = (startDate: Date, endDate: Date): React.ReactElement =>
      <Calendar maxDate={day(2026, 12, 24)} mode='range' months={2} onChange={jest.fn()} value={{ startDate, endDate }} />
    const { container, rerender } = render(range(day(2026, 12, 24), day(2026, 12, 24)))
    rerender(range(day(2026, 11, 25), day(2026, 12, 24)))
    expect(tabStops(container)).toEqual(['2026-12-24'])
  })

  it('completar el rango dos meses después deja un día alcanzable con Tab', () => {
    const { container } = render(<RangeHost initial={{ startDate: day(2026, 11, 2), endDate: day(2026, 11, 3) }} onPick={jest.fn()} />)
    fireEvent.click(button('10 de noviembre de 2026'))
    fireEvent.click(button('Mes siguiente'))
    fireEvent.click(button('Mes siguiente'))
    fireEvent.click(button('15 de enero de 2027'))
    expect(tabStops(container)).toEqual(['2027-01-15'])
  })

  it('un rango externo fuera de los límites muestra el mes permitido más cercano', () => {
    const range = (startDate: Date, endDate: Date): React.ReactElement =>
      <Calendar minDate={day(2026, 11, 25)} mode='range' onChange={jest.fn()} value={{ startDate, endDate }} />
    const { container, rerender } = render(range(day(2026, 12, 18), day(2026, 12, 18)))
    rerender(range(day(2026, 3, 1), day(2026, 3, 4)))
    expect(screen.getByRole('grid', { name: 'Noviembre 2026' })).toBeInTheDocument()
    expect(tabStops(container)).toEqual(['2026-11-25'])
  })

  it('muestra dos meses sin repetir días y no mueve la vista al elegir en el segundo', () => {
    const { container } = render(<RangeHost initial={{ startDate: day(2026, 10, 12), endDate: day(2026, 11, 18) }} months={2} onPick={jest.fn()} />)
    const keys = Array.from(container.querySelectorAll<HTMLElement>('[data-day]')).map((item) => item.dataset.day)
    expect(new Set(keys).size).toBe(61)
    const second = screen.getByRole('grid', { name: 'Noviembre 2026' })
    fireEvent.click(within(second).getByRole('button', { name: '25 de noviembre de 2026' }))
    expect(screen.getByRole('grid', { name: 'Octubre 2026' })).toBeInTheDocument()
  })
})
