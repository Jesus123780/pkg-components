import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { wasEscapeConsumed } from '../../../utils/overlayStack'
import { DropdownMenu } from './index'

const options = [{ optionName: 'Vaciar carrito', action: jest.fn() }]

describe('DropdownMenu: capa y Escape', () => {
  it('sin zIndex usa la capa del estilo; con zIndex la aplica en línea (menú sobre un modal)', () => {
    const { rerender } = render(<DropdownMenu show position={{ x: 10, y: 10 }} options={options} ariaLabel='Acciones' />)
    expect(screen.getByRole('menu', { name: 'Acciones' }).style.zIndex).toBe('')
    rerender(<DropdownMenu show position={{ x: 10, y: 10 }} options={options} ariaLabel='Acciones' zIndex={12000} />)
    expect(screen.getByRole('menu', { name: 'Acciones' }).style.zIndex).toBe('12000')
  })

  it('Escape cierra el menú y marca la pulsación como consumida (el modal de abajo no se cierra)', () => {
    const onClose = jest.fn()
    render(<DropdownMenu show position={{ x: 10, y: 10 }} options={options} onClose={onClose} />)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(wasEscapeConsumed()).toBe(true)
  })
})
