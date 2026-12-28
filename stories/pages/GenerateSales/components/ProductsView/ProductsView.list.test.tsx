import React from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'

import { LAYOUT_TYPES } from '../../constants'
import { ProductsView } from './index'

// La imagen binaria llega por el barrel de organisms.
jest.mock('../../../../../assets/images/sales.webp', () => 'sales.webp')

const product = {
  pId: 'ef3cacf2-4264',
  pName: 'Hamburguesa',
  ProPrice: 15000,
  ProDescuento: 0,
  ProImage: 'a.png',
  ProBarCode: '2277896901546',
  measureUnit: 'KILOGRAM',
  manageStock: true,
  stock: 9,
  reservedStock: 2,
  availableStock: 7,
  createdAt: '2026-12-26'
}
const inCart = { existsInSale: true, ProQuantity: 2 }
const found = (node?: Element | null): HTMLElement => {
  if (!(node instanceof HTMLElement)) throw new Error('No está en pantalla')
  return node
}
const row = (): HTMLElement => found(document.querySelector('[data-stacked]'))
const renderList = (fields: Record<string, unknown> = {}, props: Partial<React.ComponentProps<typeof ProductsView>> = {}): { dispatch: jest.Mock } => {
  const dispatch = jest.fn()
  render(
    <ProductsView
      layout={LAYOUT_TYPES.LIST}
      productsFood={[{ ...product, ...fields }] as never}
      dispatch={dispatch}
      handleDecrement={() => undefined}
      handleAddProduct={() => undefined}
      sendNotification={() => undefined}
      handleComment={() => undefined}
      handleRedirectCreateProduct={() => undefined}
      {...props}
    />
  )
  return { dispatch }
}
const width = (value: number): void => { Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, value }) }

describe('ProductsView: vista de lista', () => {
  afterEach(() => { cleanup(); width(0) })

  it('muestra código de barras, precio por unidad y disponibilidad; no el id interno ni la fecha', () => {
    renderList()
    expect(screen.getByText('2277896901546')).toBeTruthy()
    expect(screen.getByText('/ kg')).toBeTruthy()
    expect(screen.getByText('7 disponibles')).toBeTruthy()
    expect(document.body.textContent).not.toContain('ef3cacf2')
    expect(screen.queryByText('Creado')).toBeNull()
    expect(document.querySelector('s')).toBeNull()
  })

  it('tacha el precio anterior solo cuando existe', () => {
    renderList({ ProDescuento: '60000.00' })
    expect(document.querySelector('s')?.textContent).toContain('60.000')
  })

  it('agotado: lo dice y atenúa la miniatura', () => {
    renderList({ stock: 0, reservedStock: 0, availableStock: 0 })
    expect(screen.getByText('Agotado')).toBeTruthy()
    expect(document.querySelector('img')?.getAttribute('data-sold-out')).toBe('true')
  })

  it('sin control de inventario dice «No aplica»', () => {
    renderList({ manageStock: false, stock: 0, reservedStock: 0, availableStock: null })
    expect(screen.getByText('No aplica')).toBeTruthy()
  })

  it('«en pedidos» abre el localizador sin agregar el producto', () => {
    const onShowCommitments = jest.fn()
    const { dispatch } = renderList({}, { onShowCommitments })
    fireEvent.click(screen.getByRole('button', { name: 'Ver dónde están las 2 unidades en pedidos' }))
    expect(onShowCommitments).toHaveBeenCalledWith('ef3cacf2-4264', 'Hamburguesa')
    expect(dispatch).not.toHaveBeenCalled()
    // El listado no roba el foco al localizador que se abre.
    expect(document.activeElement?.getAttribute('aria-label') ?? '').not.toContain('Listado de productos')
  })

  it('con poco ancho la disponibilidad deja de ser columna, pero sigue a la vista', () => {
    width(500)
    renderList()
    expect(screen.queryByText('Disponible')).toBeNull()
    expect(screen.getAllByText('7 disponibles')).toHaveLength(1)
  })

  it('«Agregar» añade el producto', () => {
    const { dispatch } = renderList()
    fireEvent.click(screen.getByRole('button', { name: 'Agregar' }))
    expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: 'ADD_TO_CART' }))
  })

  it('la fila seleccionada del carrito activa el trazo rojo; sin agregar, no', () => {
    renderList(inCart)
    expect(row().dataset.selected).toBe('false')
    fireEvent.click(screen.getByText('Hamburguesa'))
    expect(row().dataset.selected).toBe('true')
    cleanup()
    renderList()
    fireEvent.click(screen.getByText('Hamburguesa'))
    expect(row().dataset.selected).toBe('false')
  })

  it.each([[900, 'false'], [580, 'false'], [360, 'true']])('en %d px conserva todas las acciones (apilada: %s)', (value, stacked) => {
    width(value)
    const handleComment = jest.fn()
    const { dispatch } = renderList(inCart, { handleComment })
    expect(row().dataset.stacked).toBe(stacked)
    expect(screen.queryByText('Acciones') === null).toBe(stacked === 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Comentario del producto' }))
    expect(handleComment).toHaveBeenCalledWith(expect.objectContaining({ pId: product.pId }))
    fireEvent.click(screen.getByRole('button', { name: 'Quitar del carrito' }))
    expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: 'REMOVE_PRODUCT_TO_CART' }))
    cleanup()
    renderList()
    expect(screen.getByRole('button', { name: 'Agregar' })).toBeTruthy()
  })

  it('distingue el producto que ya tiene comentario', () => {
    renderList({ ...inCart, comment: 'sin cebolla' })
    const comment = screen.getByRole('button', { name: 'Comentario del producto' })
    expect(comment.dataset.active).toBe('true')
    expect(comment.title).toBe('Editar comentario')
  })

  it('al estrechar tras mover una columna, encabezados y celdas siguen emparejados', () => {
    const observers: Array<() => void> = []
    const original = globalThis.ResizeObserver
    globalThis.ResizeObserver = class { constructor (run: () => void) { observers.push(run) } observe (): void {} unobserve (): void {} disconnect (): void {} } as never
    width(900)
    renderList()
    const header = (name: string): HTMLElement => found(screen.getAllByRole('columnheader').find(node => node.textContent?.includes(name)))
    const order = (): string[] => screen.getAllByRole('columnheader').map(node => /Producto|Precio/.exec(node.textContent ?? '')?.[0] ?? '').filter(name => name !== '')
    fireEvent.keyDown(header('Producto'), { key: 'ArrowRight', altKey: true })
    expect(order()).toEqual(['Precio', 'Producto'])
    width(360)
    act(() => { observers.forEach(run => { run() }) })
    expect(row().dataset.stacked).toBe('true')
    expect(order()).toEqual(['Producto', 'Precio'])
    expect(row().children[0].textContent).toContain('Hamburguesa')
    globalThis.ResizeObserver = original
  })

  it('al editar la cantidad, el campo conserva el foco y recibe lo que se escribe', async () => {
    const { dispatch } = renderList({ ...inCart, editing: true })
    const field = found(row().querySelector('input')) as HTMLInputElement
    field.focus()
    fireEvent.click(field)
    await act(async () => { await new Promise(resolve => requestAnimationFrame(resolve)) })
    expect(document.activeElement).toBe(field)
    fireEvent.change(field, { target: { value: '25' } })
    expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: 'ON_CHANGE', payload: expect.objectContaining({ value: '25' }) }))
  })

  it('vaciar el campo para escribir otra cantidad no quita el producto', () => {
    const { dispatch } = renderList({ ...inCart, editing: true })
    const field = found(row().querySelector('input')) as HTMLInputElement
    dispatch.mockClear()
    fireEvent.change(field, { target: { value: '' } })
    expect(field.value).toBe('')
    expect(dispatch).not.toHaveBeenCalled()
    fireEvent.change(field, { target: { value: '5' } })
    expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: 'ON_CHANGE', payload: expect.objectContaining({ value: '5' }) }))
  })

  it('copia el nombre y el ID sin agregar el producto', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    const handleAddProduct = jest.fn()
    const { dispatch } = renderList({}, { handleAddProduct })
    for (const name of ['Copiar nombre: Hamburguesa', 'Copiar ID de Hamburguesa']) {
      await act(async () => { fireEvent.click(screen.getByRole('button', { name })) })
    }
    expect(writeText.mock.calls).toEqual([['Hamburguesa'], ['ef3cacf2-4264']])
    expect(handleAddProduct).not.toHaveBeenCalled()
    expect(dispatch).not.toHaveBeenCalled()
  })

  it('el lápiz abre la ficha solo con permiso y no va dentro del botón de agregar', () => {
    renderList()
    expect(screen.queryByRole('link')).toBeNull()
    cleanup()
    renderList({}, { canEditProduct: true })
    const edit = screen.getByRole('link', { name: 'Ver o editar producto Hamburguesa' })
    expect(edit.getAttribute('href')).toBe('/products/edit?pId=ef3cacf2-4264')
    expect(edit.closest('[role=button]')).toBeNull()
  })
})
