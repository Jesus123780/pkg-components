import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { DropdownMenu } from './index'

describe('DropdownMenu — teclado', () => {
  const setup = () => {
    const actions = { open: jest.fn(), copy: jest.fn(), blocked: jest.fn(), move: jest.fn() }
    const onClose = jest.fn()
    render(<DropdownMenu
      show
      position={{ x: 0, y: 0 }}
      onClose={onClose}
      ariaLabel="Acciones de la orden T-1"
      options={[
        { optionName: 'Abrir', action: actions.open },
        { optionName: 'Copiar', action: actions.copy },
        { optionName: 'Bloqueado', action: actions.blocked, disabled: true },
        { optionName: 'Mover a LISTOS', action: actions.move, destructive: true, separatorBefore: true }
      ]}
    />)
    return { actions, onClose, menu: screen.getByRole('menu', { name: 'Acciones de la orden T-1' }) }
  }

  test('enfoca la primera opción al abrir', () => {
    setup()
    expect(document.activeElement).toHaveTextContent('Abrir')
  })

  test('flechas recorren solo opciones habilitadas y vuelven al inicio', () => {
    const { menu } = setup()
    fireEvent.keyDown(menu, { key: 'ArrowDown' })
    expect(document.activeElement).toHaveTextContent('Copiar')
    fireEvent.keyDown(menu, { key: 'ArrowDown' })
    expect(document.activeElement).toHaveTextContent('Mover a LISTOS')
    fireEvent.keyDown(menu, { key: 'ArrowDown' })
    expect(document.activeElement).toHaveTextContent('Abrir')
    fireEvent.keyDown(menu, { key: 'End' })
    expect(document.activeElement).toHaveTextContent('Mover a LISTOS')
  })

  test('Enter ejecuta la opción y cierra; Escape cierra', () => {
    const { menu, actions, onClose } = setup()
    fireEvent.keyDown(menu, { key: 'End' })
    expect(document.activeElement).toHaveAttribute('data-destructive', 'true')
    fireEvent.keyDown(document.activeElement!, { key: 'Enter' })
    expect(actions.move).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalledTimes(1)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  test('una opción deshabilitada no se ejecuta', () => {
    const { actions } = setup()
    const blocked = screen.getByRole('menuitem', { name: 'Bloqueado' })
    expect(blocked).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(blocked)
    expect(actions.blocked).not.toHaveBeenCalled()
  })
})
