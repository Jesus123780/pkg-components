import React from 'react'
import { cleanup, render, screen } from '@testing-library/react'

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

describe('MiniCardProduct: unidad de medida', () => {
  it.each([undefined, null, '', 'PIEDRA'])('sin unidad indicada (%s) no muestra nada', measureUnit => {
    const { container } = render(<MiniCardProduct {...cardProps({ measureUnit })} />)
    expect(container.querySelector('.measure_unit')).toBeNull()
    cleanup()
  })

  it.each(['default', 'catalog'])('la indica junto al precio en la tarjeta %s', variant => {
    render(<MiniCardProduct {...cardProps({ variant, measureUnit: 'POUND' })} />)
    expect(screen.getByText('/ lb').getAttribute('title')).toBe('Precio por libra')
    cleanup()
  })

  it('en el carrito acompaña a la cantidad: el precio ya es el total', () => {
    render(<MiniCardProduct {...cardProps({ canDelete: true, editable: true, measureUnit: 'KILOGRAM', ProQuantity: 2 })} />)
    expect(screen.getByText('· 2 kg')).toBeTruthy()
    expect(screen.queryByText('/ kg')).toBeNull()
    cleanup()
  })

  it('gratis no muestra precio por unidad', () => {
    const { container } = render(<MiniCardProduct {...cardProps({ free: true, measureUnit: 'POUND' })} />)
    expect(container.querySelector('.measure_unit')).toBeNull()
    cleanup()
  })

  it('se actualiza al cambiar solo la unidad', () => {
    const { rerender } = render(<MiniCardProduct {...cardProps({ measureUnit: 'POUND' })} />)
    rerender(<MiniCardProduct {...cardProps({ measureUnit: 'GRAM' })} />)
    expect(screen.getByText('/ g')).toBeTruthy()
    cleanup()
  })
})
