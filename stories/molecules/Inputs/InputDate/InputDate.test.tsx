import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { InputDate } from './index'

jest.mock('../../../atoms', () => ({ Icon: () => null }))

const date = new Date(2026, 11, 18, 12)

describe('InputDate', () => {
  it('usa ariaLabel como nombre accesible sin label visible (celda de tabla)', () => {
    render(<InputDate ariaLabel='Fecha de vencimiento de Leche' placeholder='Sin fecha' onChange={() => undefined} />)
    expect(screen.getByRole('button', { name: 'Fecha de vencimiento de Leche' })).toBeInTheDocument()
    expect(screen.getAllByText('Sin fecha').length).toBeGreaterThan(0)
  })

  it('acota el calendario simple e incluye los días límite completos', () => {
    const onChange = jest.fn()
    render(<InputDate label='Emisión' date={date} value={date} floating
      minDate={new Date(2026, 11, 17, 12)} maxDate={date} onChange={onChange} />)
    const trigger = screen.getByRole('button', { name: 'Emisión' })
    fireEvent.keyDown(trigger, { key: 'Enter' })
    const day = (number: string): HTMLButtonElement | null => screen.getByText(number).closest('button')
    expect(day('16')).toHaveClass('rdrDayDisabled')
    expect(day('17')).not.toHaveClass('rdrDayDisabled')
    expect(day('18')).not.toHaveClass('rdrDayDisabled')
    expect(day('19')).toHaveClass('rdrDayDisabled')
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).toHaveFocus()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('permite borrar con un control separado sin abrir el calendario', () => {
    const onCleanValue = jest.fn()
    render(<InputDate label='Fecha' date={date} floating showClearButton
      onChange={jest.fn()} onCleanValue={onCleanValue} />)
    const trigger = screen.getByRole('button', { name: 'Fecha' })
    const clear = screen.getByRole('button', { name: 'Quitar fecha' })
    expect(trigger).not.toContainElement(clear)
    fireEvent.click(clear)
    expect(onCleanValue).toHaveBeenCalledTimes(1)
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).toHaveFocus()
  })
})
