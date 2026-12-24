import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { AppRail } from './AppRail'

jest.mock('../../atoms', () => ({ Icon: () => null }))

const items = [
  { id: 'orders', label: 'Pedidos', icon: 'IconTicket', href: '/orders', badge: { count: 3, label: 'pedidos nuevos' } },
  { id: 'search', label: 'Buscar', icon: 'IconSearch', onClick: jest.fn() }
]

it('anuncia el badge del ítem en su nombre accesible', () => {
  render(<AppRail items={items} collapsed={false} onTogglePanel={jest.fn()} connected />)
  const link = screen.getByRole('link', { name: 'Pedidos, 3 pedidos nuevos' })
  expect(link.textContent).toBe('3')
  expect(screen.getByRole('button', { name: 'Buscar' })).toBeTruthy()
  expect(screen.queryByRole('button', { name: /Expandir menú/ })).toBeNull()
})

it('colapsado, "Expandir menú" muestra y anuncia el resumen de badges ocultos', () => {
  render(<AppRail items={items} collapsed collapsedBadge={{ count: 5, label: 'novedades' }} onTogglePanel={jest.fn()} connected />)
  const expand = screen.getByRole('button', { name: 'Expandir menú, 5 novedades' })
  expect(expand.textContent).toBe('5')
})

it('colapsado sin resumen, "Expandir menú" no lleva badge', () => {
  render(<AppRail items={items} collapsed onTogglePanel={jest.fn()} connected />)
  const expand = screen.getByRole('button', { name: 'Expandir menú' })
  expect(expand.textContent).toBe('')
})

it('muestra el botón de apagado solo cuando recibe onQuit', () => {
  const onQuit = jest.fn()
  const { rerender } = render(<AppRail items={items} collapsed={false} onTogglePanel={jest.fn()} connected />)
  expect(screen.queryByRole('button', { name: 'Salir de la aplicación' })).toBeNull()
  rerender(<AppRail items={items} collapsed={false} onTogglePanel={jest.fn()} connected onQuit={onQuit} />)
  fireEvent.click(screen.getByRole('button', { name: 'Salir de la aplicación' }))
  expect(onQuit).toHaveBeenCalledTimes(1)
})
