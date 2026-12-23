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
jest.mock('../../molecules/QuantityButtonFloat', () => ({
  QuantityButtonFloat: ({ label }: { label?: string }) => <button type='button' aria-label={label !== undefined ? `Aumentar ${label}` : undefined}>+</button>
}))
jest.mock('../../molecules', () => ({ PercentBadge: () => null }))
jest.mock('../../../utils', () => ({ getGlobalStyle: (token: string) => `var(${token})`, numberFormat: (value: unknown) => String(value) }))

// eslint-disable-next-line import/first
import { MiniCardProduct } from './index'

const props = { pId: 'p 1', pName: 'Combo Hamburguesa', ProPrice: 899, withStock: true, canEditProduct: true, manageStock: true, stock: 0, availableStock: 0 }

/** Las propiedades que importan aquí; el resto del contrato de la tarjeta no interviene. */
const cardProps = (extra: Record<string, unknown>): React.ComponentProps<typeof MiniCardProduct> => {
  const merged: Record<string, unknown> = { ...props, ...extra }
  return merged as unknown as React.ComponentProps<typeof MiniCardProduct>
}

describe('MiniCardProduct: origen de las unidades', () => {
  afterEach(cleanup)

  it('sin onOrigin no ofrece elegir ni muestra el origen', () => {
    render(<MiniCardProduct {...cardProps({ showDot: true, stockOriginLabel: 'Lote A' })} />)
    expect(screen.queryByRole('button', { name: /Elegir de dónde salen/ })).toBeNull()
    expect(screen.queryByText(/Salen de/)).toBeNull()
  })

  it('el botón abre la elección sin sumar cantidad', () => {
    const onOrigin = jest.fn()
    const onClick = jest.fn()
    render(<MiniCardProduct {...cardProps({ showDot: true, onOrigin, onClick })} />)
    fireEvent.click(screen.getByRole('button', { name: 'Elegir de dónde salen las unidades de Combo Hamburguesa' }))
    expect(onOrigin).toHaveBeenCalledTimes(1)
    expect(onClick).not.toHaveBeenCalled()
    expect(screen.queryByText(/Salen de/)).toBeNull()
  })

  it('muestra el origen elegido, lo anuncia en el botón y tocarlo no suma cantidad', () => {
    const onClick = jest.fn()
    render(<MiniCardProduct {...cardProps({ onOrigin: jest.fn(), onClick, stockOriginLabel: 'Preparado' })} />)
    fireEvent.click(screen.getByText('Salen de: Preparado'))
    expect(onClick).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Elegir de dónde salen las unidades de Combo Hamburguesa. Ahora: Preparado' })).toBeTruthy()
  })

  it('al cambiar solo la línea, el botón usa la función vigente', () => {
    const before = jest.fn()
    const after = jest.fn()
    const { rerender } = render(<MiniCardProduct {...cardProps({ onOrigin: before })} />)
    rerender(<MiniCardProduct {...cardProps({ onOrigin: after })} />)
    fireEvent.click(screen.getByRole('button', { name: /Elegir de dónde salen/ }))
    expect(before).not.toHaveBeenCalled()
    expect(after).toHaveBeenCalledTimes(1)
  })
})
