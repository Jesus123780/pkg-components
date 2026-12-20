import React from 'react'
import '@testing-library/jest-dom'
import { fireEvent, render, screen } from '@testing-library/react'
import { AmountInput } from '../index'

const wrap = (input: HTMLElement): HTMLElement => {
  const box = input.closest<HTMLElement>('[data-floating]')
  if (box === null) throw new Error('Sin contenedor con data-floating')
  return box
}

describe('AmountInput etiqueta flotante', () => {
  it('asocia la etiqueta al input con for/id', () => {
    render(<AmountInput label='Precio anterior' name='p' />)
    expect(screen.getByLabelText('Precio anterior')).toBe(screen.getByRole('textbox'))
  })

  it('vacío en reposo; sube con foco y baja al salir sin valor', () => {
    render(<AmountInput label='Precio' name='p' />)
    const input = screen.getByRole('textbox')
    expect(wrap(input)).toHaveAttribute('data-floating', 'false')
    fireEvent.focus(input)
    expect(wrap(input)).toHaveAttribute('data-floating', 'true')
    fireEvent.blur(input)
    expect(wrap(input)).toHaveAttribute('data-floating', 'false')
  })

  it('con valor 0 queda arriba', () => {
    render(<AmountInput label='Precio' name='p' value={0} />)
    expect(wrap(screen.getByRole('textbox'))).toHaveAttribute('data-floating', 'true')
  })

  it('refleja error y deshabilitado', () => {
    render(<AmountInput aria-invalid label='Precio' name='p' disabled />)
    const box = wrap(screen.getByRole('textbox'))
    expect(box).toHaveAttribute('data-invalid', 'true')
    expect(box).toHaveAttribute('data-disabled', 'true')
  })
})
