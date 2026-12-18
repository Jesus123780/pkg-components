import React from 'react'
import { render, screen } from '@testing-library/react'

jest.mock('./checkout-accounting', () => ({ formatCheckoutMoney: (value: number) => `$${value}` }))

// eslint-disable-next-line import/first
import type { CashCheckoutView } from './CashPaymentFields'
// eslint-disable-next-line import/first
import { CheckoutAccountingSummary } from './CheckoutAccountingSummary'

const checkout: CashCheckoutView = {
  kind: 'non-cash',
  receivedText: '',
  subtotal: 25000,
  delivery: 0,
  total: 25000,
  received: null,
  change: 0,
  missing: 0,
  canSubmit: true,
  message: '',
  hasItems: true,
  amountsValid: true
}
const tax = { label: 'impuestos', amount: 2700, included: true }
const rateRows = (): Array<string | null> => Array.from(document.querySelectorAll('[data-tax="rate"]')).map(row => row.textContent)

describe('CheckoutAccountingSummary: detalle fiscal', () => {
  it('con una sola tarifa muestra solo la línea del impuesto', () => {
    render(<CheckoutAccountingSummary checkout={checkout} accounting={{ gross: 25000, discount: 0, net: 25000, tax: { label: 'IVA 19%', amount: 1900, included: true } }} />)
    expect(screen.getByText('Incluye IVA 19%')).toBeTruthy()
    expect(rateRows()).toHaveLength(0)
  })

  it('con varias tarifas muestra una fila por tarifa bajo la línea de impuestos', () => {
    render(<CheckoutAccountingSummary checkout={checkout} accounting={{ gross: 25000, discount: 0, net: 25000, tax: { ...tax, breakdown: [{ label: 'IVA 19%', amount: 1900 }, { label: 'INC 8%', amount: 800 }] } }} />)
    expect(screen.getByText('Incluye impuestos')).toBeTruthy()
    expect(rateRows()).toEqual(['IVA 19%$1900', 'INC 8%$800'])
  })

  it('un desglose de una sola fila no se repite', () => {
    render(<CheckoutAccountingSummary checkout={checkout} accounting={{ gross: 25000, discount: 0, net: 25000, tax: { ...tax, breakdown: [{ label: 'IVA 19%', amount: 2700 }] } }} />)
    expect(rateRows()).toHaveLength(0)
  })

  it('sin línea de impuesto visible (solo a cargo del comercio) no hay filas por tarifa', () => {
    render(<CheckoutAccountingSummary checkout={checkout} accounting={{ gross: 25000, discount: 0, net: 25000, tax: { label: 'impuestos', amount: 0, included: true, borne: 146, breakdown: [{ label: 'Imp. bolsa', amount: 73 }, { label: 'INC 8%', amount: 73 }] } }} />)
    expect(document.querySelector('[data-tax="included"]')).toBeNull()
    expect(rateRows()).toHaveLength(0)
    expect(document.querySelector('[data-tax="borne"]')?.textContent).toBe('Impuesto a cargo del comercio (cortesía)$146')
  })

  it('sumado e incluido a la vez: la línea lleva lo sumado y una fila informativa el incluido', () => {
    const { unmount } = render(<CheckoutAccountingSummary checkout={checkout} accounting={{ gross: 25000, discount: 0, net: 25000, tax: { label: 'impuestos', amount: 800, included: false, alsoIncluded: 1900 } }} />)
    expect(document.querySelector('[data-tax="added"]')?.textContent).toBe('+ Impuestos$800')
    expect(document.querySelector('[data-tax="also-included"]')?.textContent).toBe('Incluye además impuestos$1900')
    expect(screen.getByText('Mercancía neta').nextElementSibling?.textContent).toBe('$25000')
    unmount()
    render(<CheckoutAccountingSummary checkout={checkout} accounting={{ gross: 25000, discount: 0, net: 25000, tax: { label: 'INC 8%', amount: 800, included: false } }} />)
    expect(document.querySelector('[data-tax="also-included"]')).toBeNull()
  })

  it('muestra las notas fiscales del comercio sin alterar los montos', () => {
    render(<CheckoutAccountingSummary checkout={checkout} accounting={{ gross: 25000, discount: 0, net: 25000, notes: ['Este comercio no es responsable de IVA: no se cobra IVA ni impuesto a la bolsa.'] }} />)
    expect(screen.getByText('Este comercio no es responsable de IVA: no se cobra IVA ni impuesto a la bolsa.')).toBeTruthy()
    expect(screen.getByText('Mercancía neta').nextElementSibling?.textContent).toBe('$25000')
  })

  it('sin notas ni desglose el resumen queda como antes', () => {
    render(<CheckoutAccountingSummary checkout={checkout} accounting={{ gross: 25000, discount: 0, net: 25000 }} />)
    expect(document.querySelectorAll('[data-note="fiscal"]')).toHaveLength(0)
  })
})
