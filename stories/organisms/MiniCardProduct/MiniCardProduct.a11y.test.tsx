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

describe('MiniCardProduct: accesibilidad del control de cantidad', () => {
  it('el botón para agregar lleva el nombre del producto (antes «+» sin nombre accesible)', () => {
    const cardProps: Record<string, unknown> = { ...props, withQuantity: true }
    render(<MiniCardProduct {...(cardProps as never)} />)
    expect(screen.getByRole('button', { name: 'Aumentar Combo Hamburguesa' })).toBeTruthy()
    cleanup()
  })
})
