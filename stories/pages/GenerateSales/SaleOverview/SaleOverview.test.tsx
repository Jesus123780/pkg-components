import React from 'react'
import { render, screen } from '@testing-library/react'

import { SaleOverview } from './index'

describe('SaleOverview', () => {
  it('muestra carrito, descuento %, medio de pago, caja y links con icono que abren en otra pestaña', () => {
    render(
      <SaleOverview
        lines={2}
        units={5}
        paymentMethod='Efectivo'
        discountPercent={10}
        overview={{ cash: { label: 'Caja abierta', tone: 'success', detail: 'Caja 1' }, links: [{ label: 'Gestionar caja', href: '/finance/cash' }] }}
      />
    )
    expect(screen.getByRole('group', { name: /2 productos, 5 unidades/ })).toBeTruthy()
    expect(screen.getByText('Efectivo').closest('[data-tone]')).toBeNull()
    expect(screen.getByText('Caja abierta · Caja 1').closest('[data-tone]')?.getAttribute('data-tone')).toBe('success')
    expect(screen.getByRole('status').textContent).toContain('10%')
    const link = screen.getByRole('link', { name: /Gestionar caja/ })
    expect(link.getAttribute('href')).toBe('/finance/cash')
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toContain('noopener')
    expect(link.querySelector('svg, [data-icon], i, span')).not.toBeNull()
  })

  it('sin datos: sin medio de pago, sin descuento ni caja ni links', () => {
    render(<SaleOverview lines={0} units={0} paymentMethod={null} />)
    expect(screen.getByRole('group', { name: /0 productos, 0 unidades/ })).toBeTruthy()
    expect(screen.getByText('Sin seleccionar')).toBeTruthy()
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('descuento por monto usa tag y no el badge de %', () => {
    render(<SaleOverview lines={1} units={1} paymentMethod={null} discountType='AMOUNT' discountAmount={5000} discountPercent={0} />)
    expect(screen.getByText(/^Descuento /).closest('[data-tone]')?.getAttribute('data-tone')).toBe('review')
    expect(screen.queryByRole('status')).toBeNull()
  })
})
