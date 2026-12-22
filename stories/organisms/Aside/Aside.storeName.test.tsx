import React from 'react'
import { render, screen } from '@testing-library/react'
import { Aside } from './index'

jest.mock('../../molecules', () => ({
  NavigationButtons: () => null,
  Options: ({ label, endAdornment, active, children }: { label: string, endAdornment?: React.ReactNode, active?: boolean, children?: React.ReactNode }) => (
    <div>
      <button type='button' aria-expanded={active === true}>{label}{endAdornment}</button>
      {active === true && children}
    </div>
  ),
  Pulse: () => null,
  ToggleSwitch: ({ label, checked, onChange }: { label: string, checked: boolean, onChange: (value: boolean) => void }) => (
    <input type='checkbox' aria-label={label} checked={checked} onChange={event => onChange(event.target.checked)} />
  )
}))
jest.mock('./AppRail', () => ({
  AppRail: ({ items, collapsed, collapsedBadge }: { items: Array<{ id: string, badge?: { count?: number } }>, collapsed: boolean, collapsedBadge?: { count?: number, label?: string } }) => (
    <ul>
      {collapsed && <li data-testid='rail-expand'>{collapsedBadge != null ? `${collapsedBadge.count ?? ''} ${collapsedBadge.label ?? ''}` : ''}</li>}
      {items.map(item => <li key={item.id} data-testid={`rail-${item.id}`}>{item.badge?.count ?? ''}</li>)}
    </ul>
  )
}))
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

/**
 * El nombre largo del comercio se parte en dos líneas: la altura de línea la define
 * `.sidebar-header-text` (sin unidad). Una clase `line-height-*` del átomo Text tiene la
 * misma especificidad y, con el token en rem fijo, encimaba las líneas.
 */
it('el nombre del comercio no recibe una altura de línea del átomo Text que pise la del módulo', () => {
  render(
    <Aside
      pathname='/dashboard'
      modules={[]}
      dataStore={{ storeName: 'Comercio A CENTINELA-1234567890', idStore: 'store-1' }}
      connected
      version='1'
      logicalVersion='1'
    />
  )
  const heading = screen.getByRole('heading', { name: 'Comercio A CENTINELA-1234567890' })
  expect(heading).toHaveClass('sidebar-header-text')
  expect(Array.from(heading.classList).some(name => name.startsWith('line-height-'))).toBe(false)
})
