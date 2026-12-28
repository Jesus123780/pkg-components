import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { Stepper } from './index'

const setup = (disabled: boolean): { onClick: jest.Mock, tabs: HTMLElement[] } => {
  const onClick = jest.fn()
  render(<Stepper ariaLabel='Tipo' steps={['Parcial', 'Todo']} active={0} onClick={onClick} disabled={disabled} />)
  return { onClick, tabs: screen.getAllByRole('tab') }
}

describe('Stepper deshabilitado', () => {
  it('no cambia de opción por clic, arrastre ni teclado', () => {
    const { onClick, tabs } = setup(true)
    const [first, second] = tabs
    fireEvent.click(second)
    fireEvent.pointerDown(first, { pointerId: 1, button: 0, isPrimary: true, clientX: 10 })
    fireEvent.pointerMove(first, { pointerId: 1, clientX: 300 })
    fireEvent.pointerUp(first, { pointerId: 1, clientX: 300 })
    fireEvent.keyDown(first, { key: 'ArrowRight' })
    expect(onClick).not.toHaveBeenCalled()
    expect(screen.getByRole('tablist').getAttribute('data-disabled')).toBe('true')
  })

  it('habilitado: el teclado cambia de opción', () => {
    const { onClick, tabs } = setup(false)
    fireEvent.keyDown(tabs[0], { key: 'ArrowRight' })
    expect(onClick).toHaveBeenCalledWith(1)
  })
})

describe('Stepper con contadores', () => {
  const show = (count: number): void => {
    render(<Stepper ariaLabel='Secciones' steps={['Corregir', 'Pendientes']} active={0} onClick={jest.fn()} badges={[null, { count, label: 'por autorizar' }]} />)
  }

  it('muestra el número y lo incluye en el nombre accesible solo en su pestaña', () => {
    show(3)
    expect(screen.getByRole('tab', { name: /^Pendientes\s*3 por autorizar$/ })).toHaveTextContent('3')
    expect(screen.getByRole('tab', { name: 'Corregir' })).toBeTruthy()
  })

  it('sin pendientes no pinta nada', () => {
    show(0)
    expect(screen.getByRole('tab', { name: 'Pendientes' })).toBeTruthy()
  })

  it('por encima de 99 muestra 99+', () => {
    show(150)
    expect(screen.getByText('99+')).toBeTruthy()
  })
})
