import React from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { Aside } from './index'

jest.mock('../../molecules', () => ({
  NavigationButtons: () => null,
  Options: () => null,
  Pulse: () => null,
  ToggleSwitch: () => null
}))
jest.mock('./AppRail', () => ({ AppRail: () => null }))
jest.mock('./AsideRecents', () => ({ AsideRecents: () => null }))
jest.mock('./AsideSearch', () => ({ AsideSearch: () => null }))
jest.mock('./UserMenu', () => ({ UserMenu: () => null }))
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }))
jest.mock('../Portal', () => ({
  Portal: ({ children }: { children: React.ReactNode }) => children
}))
jest.mock('react-beautiful-dnd', () => ({
  DragDropContext: ({ children }: { children: React.ReactNode }) => children,
  Droppable: ({ children }: { children: (provided: Record<string, unknown>) => React.ReactNode }) =>
    children({ innerRef: () => {}, droppableProps: {} }),
  Draggable: ({ children }: { children: (provided: Record<string, unknown>, state: Record<string, unknown>) => React.ReactNode }) =>
    children({ innerRef: () => {}, draggableProps: {}, dragHandleProps: {} }, {})
}))

const renderDashboard = (can: { createProduct: boolean, createCategory: boolean, createSale: boolean }) => {
  const setShowComponentModal = jest.fn()
  render(<Aside pathname='/dashboard/Remo-comidas/store-1' can={can} setShowComponentModal={setShowComponentModal} connected version='1' logicalVersion='1' />)
  fireEvent.click(screen.getByRole('button', { name: 'Agregar nuevo' }))
  return { menu: within(screen.getByRole('menu', { name: 'Crear nuevo' })), setShowComponentModal }
}

it('muestra las acciones autorizadas en el dashboard y abre los formularios de catálogo', () => {
  const { menu, setShowComponentModal } = renderDashboard({ createProduct: true, createCategory: true, createSale: true })
  expect(menu.getByRole('menuitem', { name: /Nueva venta/ })).toBeTruthy()
  fireEvent.click(menu.getByRole('menuitem', { name: /Nuevo producto/ }))
  expect(setShowComponentModal).toHaveBeenCalledWith(3)
  fireEvent.click(screen.getByRole('button', { name: 'Agregar nuevo' }))
  fireEvent.click(menu.getByRole('menuitem', { name: /Nueva categoría/ }))
  expect(setShowComponentModal).toHaveBeenCalledWith(4)
})

it('oculta las acciones de catálogo si el rol solo permite crear ventas', () => {
  const { menu } = renderDashboard({ createProduct: false, createCategory: false, createSale: true })
  expect(menu.getByRole('menuitem', { name: /Nueva venta/ })).toBeTruthy()
  expect(menu.queryByRole('menuitem', { name: /Nuevo producto|Nueva categoría/ })).toBeNull()
})
