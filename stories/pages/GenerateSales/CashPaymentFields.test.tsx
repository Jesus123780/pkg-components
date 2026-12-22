import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { setNumberCurrency } from '../../../utils/numberLocale'

jest.mock('../../molecules', () => ({
  AmountInput: ({ id, value }: { id: string, value: string }) => <input id={id} readOnly value={value} />
}))
jest.mock('../../atoms', () => ({ Icon: () => null }))
jest.mock('../../../helpers', () => ({ getGlobalStyle: (token: string) => `var(${token})` }))

// eslint-disable-next-line import/first
import { CashPaymentFields, suggestCashAmounts, type CashCheckoutView } from './CashPaymentFields'

const checkout = (overrides: Partial<CashCheckoutView> = {}): CashCheckoutView => ({
  kind: 'cash',
  receivedMode: 'manual',
  receivedText: '',
  subtotal: 7000,
  delivery: 0,
  total: 7000,
  received: null,
  change: 0,
  missing: 0,
  canSubmit: false,
  message: '',
  hasItems: true,
  amountsValid: true,
  ...overrides
})

describe('suggestCashAmounts', () => {
  it('sugiere billetes/redondeos por encima del total', () => {
    expect(suggestCashAmounts(7000)).toEqual([8000, 10000, 20000])
    expect(suggestCashAmounts(14500)).toEqual([15000, 16000, 20000])
    expect(suggestCashAmounts(0)).toEqual([])
  })

  it('F-04: usa las denominaciones de la moneda indicada', () => {
    expect(suggestCashAmounts(7000, 3, 'COP')).toEqual([8000, 10000, 20000])
    expect(suggestCashAmounts(12.5, 3, 'USD')).toEqual([13, 15, 20])
    expect(suggestCashAmounts(12.5, 3, 'EUR')).toEqual([13, 14, 15])
    expect(suggestCashAmounts(135, 3, 'MXN')).toEqual([140, 150, 200])
    expect(suggestCashAmounts(18.4, 3, 'PEN')).toEqual([19, 20, 50])
  })

  it('F-04: nunca sugiere billetes de COP en otra moneda', () => {
    expect(suggestCashAmounts(12, 3, 'USD').every(amount => amount < 1000)).toBe(true)
  })

  it('F-04: moneda sin tabla: sin sugerencias', () => {
    expect(suggestCashAmounts(12, 3, 'BRL')).toEqual([])
  })

  it('F-04: centavos sin error de punto flotante', () => {
    expect(suggestCashAmounts(0.3, 1, 'USD')).toEqual([1])
    expect(suggestCashAmounts(19.99, 2, 'USD')).toEqual([20, 50])
  })

  it('F-04: por defecto toma la moneda global', () => {
    setNumberCurrency('USD')
    try { expect(suggestCashAmounts(12)).toEqual([15, 20, 50]) } finally { setNumberCurrency('COP') }
  })
})

describe('CashPaymentFields', () => {
  it('"Pago exacto" envía el total en modo exacto', () => {
    const onReceivedChange = jest.fn()
    render(<CashPaymentFields checkout={checkout()} onReceivedChange={onReceivedChange} />)
    fireEvent.click(screen.getByRole('button', { name: /Pago exacto/ }))
    expect(onReceivedChange).toHaveBeenCalledWith('7000', 'exact')
  })

  it('un monto rápido envía ese valor en modo manual', () => {
    const onReceivedChange = jest.fn()
    render(<CashPaymentFields checkout={checkout()} onReceivedChange={onReceivedChange} />)
    fireEvent.click(screen.getByRole('button', { name: /10\.000/ }))
    expect(onReceivedChange).toHaveBeenCalledWith('10000', 'manual')
  })

  it('muestra el vuelto cuando el efectivo cubre el total', () => {
    render(<CashPaymentFields checkout={checkout({ receivedText: '10000', received: 10000, change: 3000, canSubmit: true })} onReceivedChange={jest.fn()} />)
    expect(screen.getByText('Vuelto')).toBeInTheDocument()
    expect(screen.getByRole('status', { hidden: true }).textContent ?? '').not.toMatch(/Faltan/)
    expect(screen.getByText(/3\.000,00/)).toBeInTheDocument()
  })

  it('con redondeo aceptado, el pago exacto sobre lo que se cobra muestra vuelto 0 (no «—»)', () => {
    render(<CashPaymentFields compact checkout={checkout({ total: 100.5, payable: 100, rounding: -0.5, receivedMode: 'exact', receivedText: '100', received: 100, change: 0, canSubmit: true })} onReceivedChange={jest.fn()} />)
    expect(screen.getByText('Pago exacto', { selector: 'span' })).toBeInTheDocument()
    expect(screen.getByText('Sin vuelto')).toBeInTheDocument()
    expect(screen.getByText(/se ajusta a lo que se cobra/)).toBeInTheDocument()
  })

  it('sin compactar y con redondeo: total de la venta, redondeo y lo que se cobra', () => {
    render(<CashPaymentFields checkout={checkout({ total: 100.5, payable: 100, rounding: -0.5 })} onReceivedChange={jest.fn()} />)
    expect(screen.getByText('Total de la venta')).toBeInTheDocument()
    expect(screen.getByText('Redondeo de efectivo')).toBeInTheDocument()
    expect(screen.getByText('A cobrar en efectivo')).toBeInTheDocument()
    expect(screen.queryByText('Total a cobrar en POS')).toBeNull()
  })

  it('sin efectivo ingresado indica qué hacer en vez de «—»', () => {
    render(<CashPaymentFields compact checkout={checkout()} onReceivedChange={jest.fn()} />)
    expect(screen.getByText('Ingresa el efectivo')).toBeInTheDocument()
    expect(screen.queryByText('—')).toBeNull()
  })

  it('muestra lo que falta cuando el efectivo no alcanza', () => {
    render(<CashPaymentFields checkout={checkout({ receivedText: '5000', received: 5000, missing: 2000 })} onReceivedChange={jest.fn()} />)
    expect(screen.getByText('Faltan')).toBeInTheDocument()
    expect(screen.getByText(/Faltan .*2\.000,00 para completar el pago/)).toBeInTheDocument()
  })

  it('en pagos que no son efectivo el vuelto no aplica', () => {
    render(<CashPaymentFields checkout={checkout({ kind: 'non-cash' })} onReceivedChange={jest.fn()} />)
    expect(screen.queryByRole('button', { name: /Pago exacto/ })).toBeNull()
    expect(screen.getByText('No aplica')).toBeInTheDocument()
  })
})
