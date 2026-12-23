import React from 'react'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'

import { GenerateSales } from './index'
import { CartLineRow, FREE_WITH_EXTRAS_NOTICE, toOrderProductLine } from './components/cart-line-row'

jest.mock('swiper', () => ({ __esModule: true, default: { use: () => undefined } }))
jest.mock('swiper/react', () => ({ Swiper: () => null, SwiperSlide: () => null }))
jest.mock('swiper/modules', () => ({ Navigation: {}, Pagination: {}, A11y: {} }))
jest.mock('../../../assets/images/sales.webp', () => 'sales.webp')
jest.mock('./components/ProductsView', () => ({ ProductsView: () => null }))

type Props = React.ComponentProps<typeof GenerateSales>
const line = {
  pId: 'p1',
  pName: 'Hamburguesa',
  ProDescription: 'Doble carne',
  ProQuantity: 2,
  unitPrice: 10000,
  ProPrice: 20000,
  comment: 'Sin cebolla',
  dataExtra: [{ exPid: 'e1', extraName: 'Queso', quantity: 1, extraPrice: 2000, newExtraPrice: 2000 }],
  dataOptional: [{ opExPid: 'o1', OptionalProName: 'Bebida', ExtProductFoodsSubOptionalAll: [{ opSubExPid: 's1', OptionalSubProName: 'Cola' }] }]
}
const salesProps = (props: Partial<Record<string, unknown>> = {}): Props => ({
  show: true,
  openAside: false,
  isLoading: false,
  productsFood: [],
  handleChangeFilter: jest.fn(),
  data: { PRODUCT: [line], counter: 2 },
  dispatch: jest.fn(),
  handleAddProduct: jest.fn(),
  handleDecrement: jest.fn(),
  numberFormat: (value: unknown) => String(value),
  salePanelStorageKey: 'test-pos',
  ...props
} as unknown as Props)
const rowHandlers = {
  onIncrement: jest.fn(),
  onDecrement: jest.fn(),
  onToggleEditing: jest.fn(),
  onChangeQuantity: jest.fn(),
  onCancelQuantity: jest.fn(),
  onConfirmQuantity: jest.fn(),
  onToggleFree: jest.fn(),
  onComment: jest.fn(),
  onSubItems: jest.fn(),
  onDelete: jest.fn()
}
const mount = (props: Partial<Record<string, unknown>> = {}): { dispatch: jest.Mock, handleFreeProducts: jest.Mock, handleComment: jest.Mock } => {
  const dispatch = jest.fn(); const handleFreeProducts = jest.fn(); const handleComment = jest.fn()
  render(<GenerateSales {...(salesProps({ dispatch, handleFreeProducts, handleComment, ...props }))} />)
  return { dispatch, handleFreeProducts, handleComment }
}
const cart = (): HTMLElement => screen.getByRole('region', { name: 'Carrito de ventas' })
const listButton = (): HTMLElement => within(cart()).getByRole('button', { name: /lista/i })

describe('Carrito: vista de cuadrícula o lista', () => {
  beforeEach(() => { window.localStorage.clear() })
  afterEach(cleanup)

  it('por defecto muestra las tarjetas y el selector', () => {
    mount()
    expect(within(cart()).queryByRole('article', { name: 'Hamburguesa' })).toBeNull()
    expect(listButton()).toBeTruthy()
  })

  it('en lista muestra la línea con descripción, comentario, complementos y opcionales', () => {
    mount()
    fireEvent.click(listButton())
    const row = within(cart()).getByRole('article', { name: 'Hamburguesa' })
    expect(row.textContent).toContain('Doble carne')
    expect(row.textContent).toContain('Sin cebolla')
    expect(row.textContent).toContain('Queso')
    expect(row.textContent).toContain('Cola')
    expect(window.localStorage.getItem('test-pos:cart-layout')).toBe('list')
  })

  it('las acciones de la lista son las mismas de la tarjeta', () => {
    const { handleFreeProducts, handleComment, dispatch } = mount()
    fireEvent.click(listButton())
    const row = within(cart()).getByRole('article', { name: 'Hamburguesa' })
    fireEvent.click(within(row).getByRole('button', { name: 'Marcar gratis' }))
    expect(handleFreeProducts).toHaveBeenCalled()
    fireEvent.click(within(row).getByRole('button', { name: 'Editar comentario de Hamburguesa' }))
    expect(handleComment).toHaveBeenCalled()
    fireEvent.click(within(row).getByRole('button', { name: 'Eliminar Hamburguesa' }))
    expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: 'REMOVE_PRODUCT_TO_CART' }))
  })

  it('ofrece elegir el origen solo si la pantalla lo admite y el producto lleva existencias', () => {
    mount()
    fireEvent.click(listButton())
    expect(within(cart()).queryByRole('button', { name: /Elegir de dónde salen/ })).toBeNull()
    cleanup()
    const handleOrigin = jest.fn()
    mount({ handleOrigin })
    // El modo de vista quedó guardado en lista.
    fireEvent.click(within(cart()).getByRole('button', { name: 'Elegir de dónde salen las unidades de Hamburguesa' }))
    expect(handleOrigin).toHaveBeenCalledWith(expect.objectContaining({ pName: 'Hamburguesa' }))
  })

  it('la tarjeta también ofrece elegir el origen', () => {
    const handleOrigin = jest.fn()
    mount({ handleOrigin })
    fireEvent.click(within(cart()).getByRole('button', { name: 'Elegir de dónde salen las unidades de Hamburguesa' }))
    expect(handleOrigin).toHaveBeenCalledWith(expect.objectContaining({ pName: 'Hamburguesa' }))
  })

  it('en lista la fila ocupa todo el ancho del carrito (el contenedor deslizable mide max-content)', () => {
    mount()
    fireEvent.click(listButton())
    const row = within(cart()).getByRole('article', { name: 'Hamburguesa' })
    const widths: string[] = []
    for (let node = row.parentElement; node !== null && node !== cart(); node = node.parentElement) widths.push(node.style.width)
    expect(widths).toContain('100%')
  })

  it('el selector vive en la barra del carrito, dentro del encabezado plegable, y solo con iconos', () => {
    mount()
    const handle = within(cart()).getByRole('button', { name: /encabezado del carrito/ })
    const region = document.getElementById(handle.getAttribute('aria-controls') ?? '')
    if (region === null) throw new Error('El asa no controla ninguna región')
    const switcher = within(region).getByRole('group', { name: /Vista del carrito/ })
    expect(within(switcher).getByRole('button', { name: 'Lista' }).textContent).toBe('')
    expect(region.textContent).toContain('Carrito')
    expect(region.textContent).toContain('1 producto · 2 unidades')
    // Al plegar el encabezado, el selector queda fuera de la navegación.
    fireEvent.click(handle)
    expect(region.getAttribute('aria-hidden')).toBe('true')
  })

  it('la barra del carrito existe también con el carrito vacío (las dos asas no se mueven)', () => {
    mount({ data: { PRODUCT: [], counter: 0 } })
    expect(within(cart()).getByRole('group', { name: /Vista del carrito/ })).toBeTruthy()
    expect(cart().textContent).toContain('Vacío')
  })

  it('en lista, los botones de cantidad tienen nombre accesible', () => {
    mount()
    fireEvent.click(listButton())
    const row = within(cart()).getByRole('article', { name: 'Hamburguesa' })
    expect(within(row).getByRole('button', { name: 'Aumentar cantidad de Hamburguesa' })).toBeTruthy()
    expect(within(row).getByRole('button', { name: 'Disminuir cantidad de Hamburguesa' })).toBeTruthy()
  })

  it('recuerda la vista elegida', () => {
    window.localStorage.setItem('test-pos:cart-layout', 'list')
    mount()
    expect(within(cart()).getByRole('article', { name: 'Hamburguesa' })).toBeTruthy()
  })

  it('una línea gratis vale 0 y conserva el precio original tachado', () => {
    const mapped = toOrderProductLine({ ...line, free: true, ProPrice: 0 })
    expect(mapped.courtesy).toBe(true)
    expect(mapped.productTotal).toBe('0')
    expect(mapped.productOriginalTotal).toBe('20000')
  })

  it('no muestra el descuento de catálogo (ProDescuento) ni un tachado que el carrito no aplicó', () => {
    render(<CartLineRow {...rowHandlers} product={{ ...line, ProDescuento: 5000 }} />)
    const row = screen.getByRole('article', { name: 'Hamburguesa' })
    expect(row.textContent).not.toMatch(/%/)
    expect(row.querySelector('del')).toBeNull()
  })

  it('sin precio original el total original es el total de la línea (sin tachado por flotantes)', () => {
    const mapped = toOrderProductLine({ pId: 'p2', pName: 'Café', ProQuantity: 3, unitPrice: 0.1, ProPrice: 0.3 })
    expect(0.1 * 3).not.toBe(0.3)
    expect(mapped.productOriginalTotal).toBe('0.3')
    expect(mapped.productTotal).toBe('0.3')
  })

  it('una línea gratis sin precio original reconstruye el original redondeado a centavos', () => {
    const mapped = toOrderProductLine({ pId: 'p2', pName: 'Café', ProQuantity: 3, unitPrice: 0.1, ProPrice: 0, free: true })
    expect(mapped.productTotal).toBe('0')
    expect(mapped.productOriginalTotal).toBe('0.3')
  })

  it('una línea gratis con complementos avisa que los complementos se cobran; sin complementos no', () => {
    render(<CartLineRow {...rowHandlers} product={{ ...line, free: true, ProPrice: 0 }} />)
    expect(screen.getByText(FREE_WITH_EXTRAS_NOTICE)).toBeTruthy()
    cleanup()
    render(<CartLineRow {...rowHandlers} product={{ ...line, free: true, ProPrice: 0, dataExtra: [] }} />)
    expect(screen.queryByText(FREE_WITH_EXTRAS_NOTICE)).toBeNull()
  })

  it('sin clave del operador no lee ni escribe la clave genérica y guarda la elección al llegar la clave', () => {
    window.localStorage.setItem('venty:pos-sale-panel:cart-layout', 'list')
    const { rerender } = render(<GenerateSales {...salesProps({ salePanelStorageKey: undefined })} />)
    expect(within(cart()).queryByRole('article', { name: 'Hamburguesa' })).toBeNull()
    fireEvent.click(listButton())
    expect(window.localStorage.getItem('venty:pos-sale-panel:cart-layout')).toBe('list')
    expect(Object.keys(window.localStorage)).toEqual(['venty:pos-sale-panel:cart-layout'])
    rerender(<GenerateSales {...salesProps({ salePanelStorageKey: 'op-1' })} />)
    expect(within(cart()).getByRole('article', { name: 'Hamburguesa' })).toBeTruthy()
    expect(window.localStorage.getItem('op-1:cart-layout')).toBe('list')
  })

  it('al llegar la clave del operador manda lo que ya tenía guardado', () => {
    window.localStorage.setItem('op-1:cart-layout', 'column')
    const { rerender } = render(<GenerateSales {...salesProps({ salePanelStorageKey: undefined })} />)
    fireEvent.click(listButton())
    rerender(<GenerateSales {...salesProps({ salePanelStorageKey: 'op-1' })} />)
    expect(within(cart()).queryByRole('article', { name: 'Hamburguesa' })).toBeNull()
    expect(window.localStorage.getItem('op-1:cart-layout')).toBe('column')
  })
})
