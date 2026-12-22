import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { CheckboxCube } from './index'

describe('CheckboxCube · estado mixto', () => {
  it('indeterminate sin marcar → el input queda mixto y se dibuja el guion', () => {
    const { container } = render(<CheckboxCube checked={false} id='cat' indeterminate label='Ventas' onChange={() => {}} />)
    const input = screen.getByRole<HTMLInputElement>('checkbox')
    expect(input.indeterminate).toBe(true)
    expect(container.querySelector('[data-indeterminate="true"]')).not.toBeNull()
  })

  it('marcado prevalece sobre indeterminate', () => {
    const { container } = render(<CheckboxCube checked id='cat' indeterminate label='Ventas' onChange={() => {}} />)
    expect(screen.getByRole<HTMLInputElement>('checkbox').indeterminate).toBe(false)
    expect(container.querySelector('[data-indeterminate="true"]')).toBeNull()
  })

  it('al cambiar de mixto a vacío se limpia la propiedad (memo incluye indeterminate)', () => {
    const { rerender } = render(<CheckboxCube checked={false} id='cat' indeterminate label='Ventas' onChange={() => {}} />)
    rerender(<CheckboxCube checked={false} id='cat' indeterminate={false} label='Ventas' onChange={() => {}} />)
    expect(screen.getByRole<HTMLInputElement>('checkbox').indeterminate).toBe(false)
  })

  it('compatibilidad: sin indeterminate se comporta como antes', () => {
    const onChange = jest.fn()
    render(<CheckboxCube checked={false} id='x' label='Uno' onChange={onChange} />)
    fireEvent.click(screen.getByLabelText('Uno'))
    expect(onChange).toHaveBeenCalledWith(expect.anything(), 'x')
    expect(screen.getByRole<HTMLInputElement>('checkbox').indeterminate).toBe(false)
  })
})
