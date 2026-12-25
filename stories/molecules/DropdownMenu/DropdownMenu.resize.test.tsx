import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { DropdownMenu } from './index'

const options = [{ optionName: 'Vaciar carrito', action: jest.fn() }]
const position = { x: 10, y: 600 }
const { innerWidth, innerHeight } = window

const resizeTo = (width: number, height: number): void => {
  Object.assign(window, { innerWidth: width, innerHeight: height })
  fireEvent(window, new Event('resize'))
}

describe('DropdownMenu: cambio de tamaño de la ventana', () => {
  beforeEach(() => {
    Object.assign(window, { innerWidth: 390, innerHeight: 844 })
    jest.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(120)
  })
  afterEach(() => {
    jest.restoreAllMocks()
    Object.assign(window, { innerWidth, innerHeight })
  })

  it('si solo cambia el alto (teclado táctil) sigue abierto y se recoloca dentro de la pantalla', () => {
    const onClose = jest.fn()
    render(<DropdownMenu show position={position} options={options} onClose={onClose} />)
    const menu = screen.getByRole('menu')
    expect(menu.style.top).toBe('600px')

    resizeTo(390, 508)
    expect(onClose).not.toHaveBeenCalled()
    // 508 de alto - 120 del menú - 8 de margen.
    expect(menu.style.top).toBe('380px')

    resizeTo(390, 844)
    expect(onClose).not.toHaveBeenCalled()
    expect(menu.style.top).toBe('600px')
  })

  it('si cambia el ancho (giro o ventana) se cierra', () => {
    const onClose = jest.fn()
    render(<DropdownMenu show position={position} options={options} onClose={onClose} />)
    resizeTo(844, 390)
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
