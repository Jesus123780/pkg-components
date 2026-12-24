import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ children, href, ...rest }: { children: React.ReactNode, href: string } & Record<string, unknown>) =>
    <a href={href} {...rest}>{children}</a>
}))
jest.mock('../../atoms', () => {
  const Pass = ({ children }: { children?: React.ReactNode }): React.ReactElement => <div>{children}</div>
  return { Barcode: () => null, Button: Pass, Divider: () => null, Icon: () => null, Row: Pass, StatusTag: ({ label, tone, title }: { label: React.ReactNode, tone: string, title?: string }) => <span data-tone={tone} title={title}>{label}</span>, Tag: () => null, Text: Pass }
})
jest.mock('../../molecules/QuantityButtonFloat', () => ({ QuantityButtonFloat: () => null }))
jest.mock('../../molecules', () => ({ PercentBadge: () => null }))
jest.mock('../../../utils', () => ({ getGlobalStyle: (token: string) => `var(${token})`, numberFormat: (value: unknown) => String(value) }))

// eslint-disable-next-line import/first
import { MiniCardProduct } from './index'

const props = { pId: 'p 1', pName: 'Combo Hamburguesa', ProPrice: 899, withStock: true, canEditProduct: true, manageStock: true, stock: 0, availableStock: 0 }
const LINK_NAME = 'Ver o editar producto Combo Hamburguesa'
const renderCard = (overrides: Record<string, unknown> = {}): void => {
  const cardProps = { ...props, ...overrides }
  render(<MiniCardProduct {...(cardProps as never)} />)
}

describe('MiniCardProduct: ver/editar desde el POS', () => {
  it('muestra la insignia con el enlace a la edición del producto', () => {
    renderCard()
    const link = screen.getByRole('link', { name: LINK_NAME })
    expect(link).toHaveAttribute('href', '/products/edit?pId=p%201')
  })

  it('navega en la misma ventana (sin target ni rel)', () => {
    renderCard()
    const link = screen.getByRole('link', { name: LINK_NAME })
    expect(link).not.toHaveAttribute('target')
    expect(link).not.toHaveAttribute('rel')
    expect(link).toHaveAttribute('title', 'Ver o editar Combo Hamburguesa')
  })

  it('sin permiso de edición (false u omitido) no se muestra', () => {
    // undefined en el spread equivale a omitir la prop: aplica el valor por defecto (false).
    renderCard({ canEditProduct: undefined })
    expect(screen.queryByRole('link', { name: /Ver o editar/ })).toBeNull()
    cleanup()
    renderCard({ canEditProduct: false })
    expect(screen.queryByRole('link', { name: /Ver o editar/ })).toBeNull()
  })

  it('con permiso pero sin pId no se muestra', () => {
    renderCard({ pId: '' })
    expect(screen.queryByRole('link', { name: /Ver o editar/ })).toBeNull()
  })

  it('el clic no se propaga a la tarjeta (no agrega al carrito)', () => {
    const parent = jest.fn()
    render(<div onClick={parent}><MiniCardProduct {...(props as never)} /></div>)
    fireEvent.click(screen.getByRole('link', { name: LINK_NAME }))
    expect(parent).not.toHaveBeenCalled()
  })

  it('fuera del POS (sin stock visible) no se muestra', () => {
    renderCard({ withStock: false })
    expect(screen.queryByRole('link', { name: /Ver o editar/ })).toBeNull()
  })
})

describe('MiniCardProduct: estado de stock con StatusTag', () => {
  afterEach(cleanup)

  it.each([
    [{ stock: 5, availableStock: 5 }, '5 disponibles', 'success'],
    [{ stock: 1, availableStock: 1 }, '1 disponible', 'success'],
    [{ stock: 2, availableStock: 0, reservedStock: 2 }, 'Todo reservado', 'pending'],
    [{ stock: 0, availableStock: 0 }, 'Agotado', 'failed'],
    [{ stock: 2, availableStock: 0, reservedStock: 5 }, 'Inventario inconsistente', 'review']
  ])('%o → %s (%s): texto completo, sin abreviar', (overrides, label, tone) => {
    renderCard({ canEditProduct: false, ...overrides })
    expect(screen.getByText(label).closest('[data-tone]')?.getAttribute('data-tone')).toBe(tone)
    expect(screen.queryByText(/disp\./)).toBeNull()
  })

  it('el tag conserva el desglose en title', () => {
    renderCard({ canEditProduct: false, stock: 7, availableStock: 6, reservedStock: 1 })
    const tag = screen.getByText('6 disponibles').closest('[data-tone]')
    expect(tag?.getAttribute('title')).toBe('6 disponibles para vender · 1 apartadas (mesas y lista de espera) · 7 en inventario')
  })
})

describe('MiniCardProduct: "N en pedidos" abre el localizador', () => {
  afterEach(cleanup)

  it('con onShowCommitments es un botón que no propaga el clic', () => {
    const onShowCommitments = jest.fn()
    const parent = jest.fn()
    const cardProps = { ...props, canEditProduct: false, stock: 7, availableStock: 6, reservedStock: 1, onShowCommitments }
    render(<div onClick={parent}><MiniCardProduct {...(cardProps as never)} /></div>)
    fireEvent.click(screen.getByRole('button', { name: 'Ver dónde está la unidad en pedidos' }))
    expect(onShowCommitments).toHaveBeenCalledTimes(1)
    expect(parent).not.toHaveBeenCalled()
  })

  it('sin onShowCommitments sigue siendo texto', () => {
    renderCard({ canEditProduct: false, stock: 7, availableStock: 6, reservedStock: 1 })
    expect(screen.getByText(/1 en pedidos/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /en pedidos/ })).toBeNull()
  })
})

describe('MiniCardProduct: producto sin control de inventario ya enviado a un pedido', () => {
  afterEach(cleanup)
  const unmanaged = { canEditProduct: false, manageStock: false, stock: 0, availableStock: 0, reservedStock: 0 }

  it('muestra «N en pedidos» sin etiqueta de disponibilidad', () => {
    renderCard({ ...unmanaged, openOrderUnits: 2 })
    expect(screen.getByText(/2 en pedidos/)).toBeTruthy()
    expect(screen.queryByText(/disponible|Agotado|reservado/i)).toBeNull()
  })

  it('con onShowCommitments abre el localizador sin agregar el producto', () => {
    const onShowCommitments = jest.fn()
    const onClick = jest.fn()
    const cardProps = { ...props, ...unmanaged, openOrderUnits: 1, onShowCommitments, onClick }
    render(<MiniCardProduct {...(cardProps as never)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ver dónde está la unidad en pedidos' }))
    expect(onShowCommitments).toHaveBeenCalledWith('p 1', 'Combo Hamburguesa')
    expect(onClick).not.toHaveBeenCalled()
  })

  it.each([[0], [null], [undefined]])('sin unidades en pedidos (%p) la tarjeta queda como siempre', (openOrderUnits) => {
    renderCard({ ...unmanaged, openOrderUnits })
    expect(screen.queryByText(/en pedidos/)).toBeNull()
  })

  it('con control de inventario manda lo reservado, no el conteo de pedidos', () => {
    renderCard({ canEditProduct: false, stock: 7, availableStock: 6, reservedStock: 1, openOrderUnits: 5 })
    expect(screen.getByText(/1 en pedidos/)).toBeTruthy()
    expect(screen.queryByText(/5 en pedidos/)).toBeNull()
  })
})
