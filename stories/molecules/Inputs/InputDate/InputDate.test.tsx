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
    expect(day('16')).toBeDisabled()
    expect(day('17')).toBeEnabled()
    expect(day('18')).toBeEnabled()
    expect(day('19')).toBeDisabled()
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

  it('con la etiqueta dentro conserva nombre accesible, descripción y borrado', () => {
    const onCleanValue = jest.fn()
    render(<InputDate label='Fecha esperada' labelPlacement='inside' date={date} value={date} floating showClearButton
      onChange={jest.fn()} onCleanValue={onCleanValue} />)
    const trigger = screen.getByRole('button', { name: 'Fecha esperada' })
    expect(trigger).toHaveAccessibleDescription(/18/)
    const clear = screen.getByRole('button', { name: 'Quitar fecha esperada' })
    expect(trigger).not.toContainElement(clear)
    fireEvent.click(clear)
    expect(onCleanValue).toHaveBeenCalledTimes(1)
    expect(trigger).toHaveFocus()
  })

  it('con la etiqueta dentro y sin fecha muestra el texto de ayuda', () => {
    render(<InputDate label='Fecha esperada' labelPlacement='inside' placeholder='Sin fecha' onChange={jest.fn()} />)
    expect(screen.getByRole('button', { name: 'Fecha esperada' })).toHaveAccessibleDescription('Sin fecha')
  })
})
