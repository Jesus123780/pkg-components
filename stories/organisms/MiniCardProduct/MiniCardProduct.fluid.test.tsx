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

describe('MiniCardProduct: tarjeta fluida (opt-in)', () => {
  it('por defecto conserva el ancho fijo y el alto mínimo de 270 px', () => {
    const { container } = render(<MiniCardProduct {...cardProps({ height: 224 })} />)
    const root = container.firstElementChild as HTMLElement
    expect(root.className).not.toContain('fluid')
    expect(root.style.height).toBe('270px')
    cleanup()
  })

  it('fluid ocupa su celda y respeta el alto recibido (rejilla táctil)', () => {
    const { container } = render(<MiniCardProduct {...cardProps({ height: 224, fluid: true })} />)
    const root = container.firstElementChild as HTMLElement
    expect(root.className).toContain('fluid')
    expect(root.style.height).toBe('224px')
    cleanup()
  })

  it('fluid conserva el control de cantidad y el enlace de edición', () => {
    render(<MiniCardProduct {...cardProps({ fluid: true, withQuantity: true })} />)
    expect(screen.getByRole('button', { name: 'Aumentar Combo Hamburguesa' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ver o editar producto Combo Hamburguesa' })).toBeTruthy()
    cleanup()
  })
})
