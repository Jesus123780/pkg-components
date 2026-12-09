import { act, fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { InputTimeHours } from './index'

const times = ['08:00', '08:30', '09:00']

/** PatternFormat notifica el foco en un setTimeout; se avanza para abrir la lista. */
const focusInput = (): HTMLElement => {
  const input = screen.getByRole('textbox')
  fireEvent.focus(input)
  act(() => { jest.runOnlyPendingTimers() })
  return input
}

describe('InputTimeHours', () => {
  beforeEach(() => { jest.useFakeTimers() })
  afterEach(() => { jest.useRealTimers() })

  it('selecciona la sugerencia aunque el clic tarde: el mousedown no quita el foco', () => {
    const onSelected = jest.fn()
    render(<InputTimeHours times={times} value='' onSelected={onSelected} />)

    focusInput()
    const option = screen.getByText('08:30')

    // preventDefault en mousedown => el navegador no dispara blur sobre el input.
    expect(fireEvent.mouseDown(option)).toBe(false)
    fireEvent.click(option)

    expect(onSelected).toHaveBeenCalledWith('08:30')
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('reabre la lista al hacer clic en el input ya enfocado', () => {
    render(<InputTimeHours times={times} value='' />)
    const input = focusInput()

    fireEvent.click(screen.getByText('08:00'))
    expect(screen.queryByRole('listbox')).toBeNull()

    fireEvent.click(input)
    expect(screen.getByRole('listbox')).toBeTruthy()
  })

  it('confirma una hora escrita a mano solo cuando está completa y es válida', () => {
    const onSelected = jest.fn()
    render(<InputTimeHours times={times} value='' onSelected={onSelected} />)
    const input = screen.getByRole('textbox')

    fireEvent.change(input, { target: { value: '10' } })
    expect(onSelected).not.toHaveBeenCalled()

    fireEvent.change(input, { target: { value: '1045' } })
    expect(onSelected).toHaveBeenCalledWith('10:45')
  })

  it('marca la opción seleccionada', () => {
    render(<InputTimeHours times={times} value='09:00' />)
    focusInput()

    expect(screen.getByText('09:00').getAttribute('aria-selected')).toBe('true')
  })
})
