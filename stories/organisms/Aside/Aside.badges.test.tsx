import React from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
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

const modules = [
  { mId: 'orders', mName: 'Pedidos', mPath: 'orders', mIcon: 'IconTicket', subModules: [] },
  {
    mId: 'finance',
    mName: 'Finanzas',
    mPath: 'finance',
    mIcon: 'IconTicket',
    subModules: [
      { smId: 'c', smName: 'Cancelaciones', smPath: 'finance/cancellations', smIcon: 'IconTicket' },
      { smId: 'r', smName: 'Devoluciones', smPath: 'finance/refunds', smIcon: 'IconTicket' }
    ]
  }
]

const renderAside = (pathname: string, badges: Record<string, { count?: number, label?: string, dot?: boolean }>) =>
  render(<Aside pathname={pathname} modules={modules} badges={badges} connected version='1' logicalVersion='1' />)

it('anuncia el contador en el nombre accesible de la entrada y en el rail', () => {
  renderAside('/dashboard', { orders: { count: 3, label: 'pedidos nuevos' } })
  expect(screen.getByRole('link', { name: 'Pedidos, 3 pedidos nuevos' })).toBeTruthy()
  expect(screen.getByTestId('rail-orders').textContent).toBe('3')
})

it('resume los avisos de los submódulos en la cabecera del grupo cerrado', () => {
  renderAside('/dashboard', { 'finance/cancellations': { count: 2 }, 'finance/refunds': { count: 1 } })
  const header = screen.getByRole('button', { name: /Finanzas/ })
  expect(header.getAttribute('aria-expanded')).toBe('false')
  expect(header.textContent).toContain('3')
  expect(header.textContent).toContain('3 novedades')
})

it('con el grupo abierto, cada submódulo muestra su propio contador', () => {
  renderAside('/finance/refunds', { 'finance/cancellations': { count: 2 }, 'finance/refunds': { count: 1 } })
  const header = screen.getByRole('button', { name: /Finanzas/ })
  expect(header.getAttribute('aria-expanded')).toBe('true')
  expect(header.textContent).toBe('Finanzas')
  expect(screen.getByRole('link', { name: 'Cancelaciones, 2 novedades' })).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Devoluciones, 1 novedad' })).toBeTruthy()
})

it('sin badges no cambia los nombres accesibles', () => {
  renderAside('/dashboard', {})
  expect(screen.getByRole('link', { name: 'Pedidos' })).toBeTruthy()
})

it('no duplica la cuenta si un submódulo comparte la ruta del grupo', () => {
  render(
    <Aside
      pathname='/dashboard'
      connected
      version='1'
      logicalVersion='1'
      modules={[{ mId: 'v', mName: 'Ventas', mPath: 'orders', mIcon: 'IconTicket', subModules: [{ smId: 'p', smName: 'Pedidos', smPath: 'orders', smIcon: 'IconTicket' }] }]}
      badges={{ orders: { count: 4, label: 'pedidos nuevos' } }}
    />
  )
  expect(screen.getByRole('button', { name: /Ventas/ }).textContent).toBe('Ventas4, 4 pedidos nuevos')
})

it('el asa del borde contrae con teclado (flecha izquierda o Enter)', () => {
  const handleCollapsedMenu = jest.fn()
  render(<Aside pathname='/dashboard' modules={modules} connected version='1' logicalVersion='1' handleCollapsedMenu={handleCollapsedMenu} />)
  const handle = screen.getByRole('button', { name: 'Contraer menú lateral' })
  expect(handle.getAttribute('aria-expanded')).toBe('true')
  // Fuera del orden de tabulación (el botón de la cabecera ya lo cubre); la instrucción va en el title.
  expect(handle.getAttribute('tabindex')).toBe('-1')
  expect(handle.getAttribute('title')).toMatch(/Arrastra/)
  fireEvent.keyDown(handle, { key: 'ArrowRight' })
  expect(handleCollapsedMenu).not.toHaveBeenCalled()
  fireEvent.keyDown(handle, { key: 'ArrowLeft' })
  fireEvent.click(handle, { detail: 0 })
  expect(handleCollapsedMenu).toHaveBeenCalledTimes(2)
})

it('con el grupo abierto que comparte ruta con un submódulo, la cabecera no repite el contador', () => {
  render(
    <Aside
      pathname='/orders'
      connected
      version='1'
      logicalVersion='1'
      modules={[{ mId: 'v', mName: 'Ventas', mPath: 'orders', mIcon: 'IconTicket', subModules: [{ smId: 'p', smName: 'Pedidos', smPath: 'orders', smIcon: 'IconTicket' }] }]}
      badges={{ orders: { count: 4, label: 'pedidos nuevos' } }}
    />
  )
  const header = screen.getByRole('button', { name: /Ventas/ })
  expect(header.getAttribute('aria-expanded')).toBe('true')
  expect(header.textContent).toBe('Ventas')
  expect(screen.getByRole('link', { name: 'Pedidos, 4 pedidos nuevos' })).toBeTruthy()
})

it('colapsado, "Expandir menú" suma los badges que no tienen atajo en el rail', () => {
  render(
    <Aside
      pathname='/dashboard'
      modules={modules}
      connected
      version='1'
      logicalVersion='1'
      isCollapsedMenu
      badges={{ orders: { count: 3 }, 'finance/cancellations': { count: 2 }, 'finance/refunds': { count: 1 } }}
    />
  )
  expect(screen.getByTestId('rail-orders').textContent).toBe('3')
  // `orders` ya está en el rail: solo se suman los de Finanzas.
  expect(screen.getByTestId('rail-expand').textContent).toBe('3 novedades')
})

it('colapsado, "Expandir menú" ignora badges de rutas que no están en el menú', () => {
  render(
    <Aside
      pathname='/dashboard'
      modules={modules}
      connected
      version='1'
      logicalVersion='1'
      isCollapsedMenu
      badges={{ inventory: { count: 9 }, 'finance/refunds': { count: 1 } }}
    />
  )
  expect(screen.getByTestId('rail-expand').textContent).toBe('1 ')
})

it('expandido no envía resumen a "Expandir menú"', () => {
  renderAside('/dashboard', { 'finance/cancellations': { count: 2 } })
  expect(screen.queryByTestId('rail-expand')).toBeNull()
})

const pointer = (type: string, init: { clientX: number, clientY?: number, pointerId?: number, buttons?: number }): Event => {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: init.clientX, clientY: init.clientY ?? 0, buttons: init.buttons ?? 1 })
  Object.defineProperty(event, 'pointerId', { value: init.pointerId ?? 1 })
  Object.defineProperty(event, 'pointerType', { value: 'touch' })
  return event
}

const swipeLeft = (target: Element): void => {
  act(() => {
    fireEvent(target, pointer('pointerdown', { clientX: 300, buttons: 1 }))
    fireEvent(target, pointer('pointermove', { clientX: 280 }))
    fireEvent(target, pointer('pointermove', { clientX: 100 }))
    fireEvent(target, pointer('pointerup', { clientX: 100, buttons: 0 }))
  })
}

it('en móvil deslizar a la izquierda cierra el cajón, salvo en "Editar menú"', () => {
  const setCollapsed = jest.fn()
  render(<Aside pathname='/dashboard' modules={modules} connected version='1' logicalVersion='1' isMobile collapsed setCollapsed={setCollapsed} />)
  const drawer = screen.getByRole('dialog', { name: 'Menú de navegación' })

  fireEvent.click(screen.getByRole('checkbox', { name: 'Editar menú' }))
  setCollapsed.mockClear()
  swipeLeft(drawer)
  expect(setCollapsed).not.toHaveBeenCalled()

  fireEvent.click(screen.getByRole('checkbox', { name: 'Editar menú' }))
  swipeLeft(drawer)
  expect(setCollapsed).toHaveBeenCalledWith(false)
})
