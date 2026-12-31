import React from 'react'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { GenerateSales } from './index'

// Mismos dobles que el resto de pruebas de GenerateSales: aquí se cubre la composición compacta.
jest.mock('../../../assets/images/sales.webp', () => 'sales.webp')
jest.mock('./components/ProductsView', () => ({
  ProductsView: ({ touch }: { touch?: boolean }) => <div data-testid='catalogo' data-touch={String(touch === true)} />
}))
jest.mock('./components/products-sales', () => ({
  ProductsSales: ({ layout, data }: { layout: string, data: { PRODUCT: unknown[] } }) => (
    <div data-testid='lineas' data-layout={layout} data-lines={data.PRODUCT.length} />
  )
}))
jest.mock('../../organisms/CommitmentsLocator', () => ({ CommitmentsLocator: () => null }))
jest.mock('../../organisms/PendingOrdersManager/PendingOrdersManager', () => ({
  PendingOrdersManager: ({ show, onResumePendingOrder }: { show: boolean, onResumePendingOrder: (id: string) => void }) => (
    show
      ? <div role='region' aria-label='Pedidos pendientes'><button type='button' onClick={() => { onResumePendingOrder('o-1') }}>retomar</button></div>
      : null
  )
}))

const LINE = { pId: 'p-1', pName: 'Hamburguesa', ProQuantity: 2, ProPrice: 20000 }
const withCart = { PRODUCT: [LINE], counter: 2, payId: 'cash', getOneTags: { nameTag: '' } }
const emptyCart = { PRODUCT: [], counter: 0, payId: 'cash', getOneTags: { nameTag: '' } }

/** Pantalla del dispositivo: la composición se decide por su lado corto y el ancho del contenedor. */
const setScreen = (width: number, height: number): void => {
  Object.defineProperty(window, 'screen', { configurable: true, value: { width, height } })
}

const renderSales = (props: Record<string, unknown> = {}): ReturnType<typeof render> =>
  render(<GenerateSales {...({
    show: true,
    openAside: false,
    isLoading: false,
    productsFood: [],
    data: withCart,
    totalProductPrice: '$ 20.000,00',
    paymentMethods: [{ id: 'cash', name: 'Efectivo' }],
    ...props
  } as unknown as React.ComponentProps<typeof GenerateSales>)} />)

const cartBar = (): HTMLElement => screen.getByRole('button', { name: /^(Ver carrito|Carrito vacío)/ })
const openMenu = (): HTMLElement => {
  fireEvent.click(screen.getByRole('button', { name: /^Más acciones/ }))
  return screen.getByRole('menu', { name: 'Más acciones de la venta' })
}

describe('GenerateSales: composición compacta (teléfonos)', () => {
  const originalScreen = window.screen
  beforeEach(() => { setScreen(360, 640) })
  afterEach(() => {
    cleanup()
    Object.defineProperty(window, 'screen', { configurable: true, value: originalScreen })
  })

  it('escritorio conserva las dos columnas: sin barra del carrito ni encabezado compacto', () => {
    setScreen(1920, 1080)
    jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement): DOMRect {
      return this.hasAttribute('data-composition') ? new DOMRect(0, 0, 1920, 1080) : new DOMRect(0, 0, 0, 0)
    })
    try {
      renderSales()
      expect(screen.queryByRole('button', { name: /^Ver carrito/ })).toBeNull()
      expect(screen.queryByRole('button', { name: /^Más acciones/ })).toBeNull()
      expect(screen.getByTestId('catalogo').getAttribute('data-touch')).toBe('false')
      expect(screen.getByTestId('lineas').getAttribute('data-layout')).toBe('grid')
    } finally {
      jest.restoreAllMocks()
    }
  })

  it('en teléfono muestra el catálogo táctil con la barra del carrito; el carrito no se monta hasta abrirlo', () => {
    renderSales()
    expect(screen.getByTestId('catalogo').getAttribute('data-touch')).toBe('true')
    expect(screen.queryByTestId('lineas')).toBeNull()
    expect(cartBar().textContent).toContain('Ver carrito · 2')
    expect(cartBar().textContent).toContain('$ 20.000,00')
  })

  it('un teléfono en horizontal sigue en la composición compacta', () => {
    setScreen(640, 360)
    renderSales()
    expect(cartBar()).toBeTruthy()
  })

  it('abrir y cerrar el carrito no despacha nada al carrito y conserva el catálogo montado', () => {
    const dispatch = jest.fn()
    renderSales({ dispatch })
    const catalog = screen.getByTestId('catalogo')
    fireEvent.click(cartBar())
    expect(screen.getByRole('heading', { name: 'Carrito' })).toBeTruthy()
    expect(screen.getByTestId('lineas').getAttribute('data-layout')).toBe('list')
    // El catálogo queda montado (oculto) para conservar scroll, búsqueda y página.
    expect(screen.getByTestId('catalogo')).toBe(catalog)
    fireEvent.click(screen.getByRole('button', { name: 'Volver al catálogo' }))
    expect(screen.queryByTestId('lineas')).toBeNull()
    expect(screen.getByRole('heading', { name: 'Nueva venta' })).toBeTruthy()
    expect(dispatch).not.toHaveBeenCalled()
  })

  it('carrito vacío: la barra queda deshabilitada y no abre el carrito', () => {
    renderSales({ data: emptyCart })
    expect((cartBar() as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(cartBar())
    expect(screen.queryByTestId('lineas')).toBeNull()
  })

  it('«Cobrar» pide abrir el cobro de forma idempotente (un doble toque no lo cierra)', () => {
    const handleOpenAside = jest.fn()
    renderSales({ handleOpenAside })
    fireEvent.click(cartBar())
    const charge = screen.getByRole('button', { name: /^Cobrar/ })
    expect(charge.textContent).toContain('$ 20.000,00')
    fireEvent.click(charge)
    fireEvent.click(charge)
    expect(handleOpenAside.mock.calls).toEqual([[true], [true]])
  })

  it('con el envío en curso, «Cobrar» y las acciones de la venta quedan bloqueados', () => {
    renderSales({ isSubmittingSale: true, onSendToTable: jest.fn(), isPendingOrdersReady: true })
    fireEvent.click(cartBar())
    expect(screen.getByRole<HTMLButtonElement>('button', { name: /^Cobrar/ }).disabled).toBe(true)
    const actions = screen.getByRole('group', { name: 'Acciones de la venta' })
    for (const button of within(actions).getAllByRole('button')) expect((button as HTMLButtonElement).disabled).toBe(true)
  })

  it('al vaciarse el carrito (venta registrada, espera, mesa) vuelve al catálogo', () => {
    const { rerender } = renderSales()
    fireEvent.click(cartBar())
    expect(screen.getByTestId('lineas')).toBeTruthy()
    rerender(<GenerateSales {...({ show: true, openAside: false, productsFood: [], data: emptyCart, totalProductPrice: '$ 0,00' } as unknown as React.ComponentProps<typeof GenerateSales>)} />)
    expect(screen.queryByTestId('lineas')).toBeNull()
    expect(screen.getByRole('heading', { name: 'Nueva venta' })).toBeTruthy()
  })

  it('el detalle del total se despliega a pedido (progressive disclosure)', () => {
    renderSales()
    fireEvent.click(cartBar())
    const toggle = screen.getByRole('button', { name: /detalle de la venta$/ })
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByRole('group', { name: /^Resumen de la venta/ })).toBeNull()
    fireEvent.click(toggle)
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByRole('group', { name: /^Resumen de la venta/ })).toBeTruthy()
  })

  it('el menú conserva las acciones de la venta: espera, mesa, vaciar, vista y filtros', () => {
    const dispatch = jest.fn()
    const handleSavePendingOrder = jest.fn()
    const onSendToTable = jest.fn()
    renderSales({ dispatch, handleSavePendingOrder, onSendToTable, pendingOrdersCount: 3, isPendingOrdersReady: true })
    const names = Array.from(openMenu().querySelectorAll('[role^="menuitem"]')).map(item => item.textContent)
    expect(names).toEqual(expect.arrayContaining([
      'Ventas en espera (3)', 'Poner en espera', 'Enviar a mesa', 'Cliente: Sin cliente',
      'Catálogo en cuadrícula', 'Catálogo en lista', 'Limpiar filtros', 'Vaciar carrito'
    ]))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Poner en espera' }))
    expect(handleSavePendingOrder).toHaveBeenCalledTimes(1)
    fireEvent.click(within(openMenu()).getByRole('menuitem', { name: 'Enviar a mesa' }))
    expect(onSendToTable).toHaveBeenCalledTimes(1)
    fireEvent.click(within(openMenu()).getByRole('menuitem', { name: 'Vaciar carrito' }))
    expect(dispatch).toHaveBeenCalledWith({ type: 'REMOVE_ALL_PRODUCTS' })
    fireEvent.click(within(openMenu()).getByRole('menuitem', { name: 'Ventas en espera (3)' }))
    expect(screen.getByRole('region', { name: 'Pedidos pendientes' })).toBeTruthy()
  })

  it('retomar una venta en espera muestra el carrito recuperado', () => {
    const handleResumePendingOrder = jest.fn()
    renderSales({ handleResumePendingOrder, pendingOrdersCount: 1, isPendingOrdersReady: true })
    fireEvent.click(within(openMenu()).getByRole('menuitem', { name: 'Ventas en espera (1)' }))
    fireEvent.click(screen.getByRole('button', { name: 'retomar' }))
    expect(handleResumePendingOrder).toHaveBeenCalledWith('o-1')
    expect(screen.getByTestId('lineas')).toBeTruthy()
  })

  it('el escáner se ofrece junto al buscador y en el menú solo cuando el contenedor lo provee', () => {
    const onBarcode = jest.fn()
    const onQr = jest.fn()
    const { unmount } = renderSales()
    expect(screen.queryByRole('button', { name: 'Escanear código de barras' })).toBeNull()
    unmount()
    renderSales({ scanner: { onBarcode, onQr } })
    fireEvent.click(screen.getByRole('button', { name: 'Escanear código de barras' }))
    expect(onBarcode).toHaveBeenCalledTimes(1)
    fireEvent.click(within(openMenu()).getByRole('menuitem', { name: 'Escanear código QR' }))
    expect(onQr).toHaveBeenCalledTimes(1)
  })

  it('verificar pagos con QR se ofrece en el menú solo cuando el contenedor lo provee', () => {
    const onPayments = jest.fn()
    const { unmount } = renderSales({ scanner: { onQr: jest.fn() } })
    expect(within(openMenu()).queryByRole('menuitem', { name: 'Verificar pago con QR' })).toBeNull()
    unmount()
    renderSales({ scanner: { onPayments } })
    fireEvent.click(within(openMenu()).getByRole('menuitem', { name: 'Verificar pago con QR' }))
    expect(onPayments).toHaveBeenCalledTimes(1)
  })

  it('cerrar el POS usa setShow(false), como el botón del encabezado de escritorio', () => {
    const setShow = jest.fn()
    renderSales({ setShow })
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar punto de venta' }))
    expect(setShow).toHaveBeenCalledWith(false)
  })

  it('variante embebida: sin botón de cerrar', () => {
    renderSales({ variant: 'embedded' })
    expect(screen.queryByRole('button', { name: 'Cerrar punto de venta' })).toBeNull()
    expect(cartBar()).toBeTruthy()
  })

  it('pedido de mesa: título, envío a la mesa y salida desde el menú', () => {
    const onSendOrder = jest.fn()
    const onExit = jest.fn()
    const onChangeTable = jest.fn()
    renderSales({ tableMode: { kind: 'order', tableName: 'Mesa 3', onSendOrder, onExit, onChangeTable } })
    expect(screen.getByRole('heading', { name: 'Pedido · Mesa 3' })).toBeTruthy()
    const menu = openMenu()
    expect(within(menu).queryByRole('menuitem', { name: 'Poner en espera' })).toBeNull()
    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Cambiar mesa' }))
    expect(onChangeTable).toHaveBeenCalledTimes(1)
    fireEvent.click(cartBar())
    fireEvent.click(screen.getByRole('button', { name: 'Enviar a Mesa 3' }))
    expect(onSendOrder).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: 'Salir' }))
    expect(onExit).toHaveBeenCalledTimes(1)
  })

  it('cobro de mesa: «Continuar» abre el cobro y no se ofrece vaciar el carrito', () => {
    const handleOpenAside = jest.fn()
    const onExit = jest.fn()
    renderSales({ handleOpenAside, tableMode: { kind: 'charge', tableName: 'Mesa 3', onExit } })
    expect(within(openMenu()).queryByRole('menuitem', { name: 'Vaciar carrito' })).toBeNull()
    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.click(cartBar())
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(handleOpenAside).toHaveBeenCalledWith(true)
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar cobro' }))
    expect(onExit).toHaveBeenCalledTimes(1)
  })

  it('avisa la composición vigente al contenedor', () => {
    const onCompositionChange = jest.fn()
    renderSales({ onCompositionChange })
    expect(onCompositionChange).toHaveBeenLastCalledWith('compact')
  })
})
