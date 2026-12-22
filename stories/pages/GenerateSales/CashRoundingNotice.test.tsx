import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'

jest.mock('../../atoms', () => ({
  Icon: () => null,
  Button: ({ children, onClick, disabled }: { children: React.ReactNode, onClick: () => void, disabled?: boolean }) =>
    <button type='button' onClick={onClick} disabled={disabled}>{children}</button>
}))
jest.mock('../../../utils', () => ({ getGlobalStyle: (token: string) => `var(${token})` }))
jest.mock('./checkout-accounting', () => ({ formatCheckoutMoney: (value: number) => `$${value}` }))

// eslint-disable-next-line import/first
import { CashRoundingNotice, type CashRoundingView } from './CashRoundingNotice'
// eslint-disable-next-line import/first
import { CheckoutAccountingSummary } from './CheckoutAccountingSummary'

const offer = (patch: Partial<CashRoundingView> = {}): CashRoundingView => ({
  message: 'El total $899 no se puede pagar exacto en efectivo',
  total: 899,
  payable: 850,
  rounding: -49,
  unit: 50,
  active: false,
  accept: jest.fn(),
  clear: jest.fn(),
  ...patch
})

describe('CashRoundingNotice', () => {
  it('pendiente (grande): explica sin duplicar la alerta ni la acción del pie', () => {
    render(<CashRoundingNotice rounding={offer()} />)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByLabelText('Redondeo de efectivo')).toHaveTextContent('no se puede pagar exacto')
    expect(screen.getByText(/los \$49 se registran como redondeo/)).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('aceptado: una línea con el redondeo y la venta registrada (el desglose está en el pie), y permite quitarlo', () => {
    const view = offer({ active: true })
    render(<CashRoundingNotice rounding={view} />)
    const applied = screen.getByLabelText('Redondeo de efectivo aplicado')
    expect(applied).toHaveTextContent('Redondeo aplicado− $49')
    expect(applied).toHaveTextContent('El cliente paga $850 en efectivo.')
    expect(applied).not.toHaveTextContent('A cobrar en efectivo')
    fireEvent.click(screen.getByRole('button', { name: 'Quitar redondeo' }))
    expect(view.clear).toHaveBeenCalledTimes(1)
  })

  it('bloqueado mientras se procesa la venta', () => {
    render(<CashRoundingNotice rounding={offer()} compact disabled />)
    expect(screen.getByRole('button', { name: 'Redondear a $850' })).toBeDisabled()
  })
})

describe('CashRoundingNotice compacto (pie fijo)', () => {
  it('pendiente: explica el bloqueo y permite aceptar desde el pie', () => {
    const view = offer({ total: 881.02, payable: 850, rounding: -31.02 })
    render(<CashRoundingNotice rounding={view} compact />)
    expect(screen.getByRole('alert')).toHaveTextContent('$881.02 no se puede pagar exacto en efectivo (moneda mínima $50)')
    fireEvent.click(screen.getByRole('button', { name: 'Redondear a $850' }))
    expect(view.accept).toHaveBeenCalledTimes(1)
  })

  it('aceptado: no ocupa el pie', () => {
    const { container } = render(<CashRoundingNotice rounding={offer({ active: true })} compact />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('CheckoutAccountingSummary con redondeo', () => {
  const checkout = { kind: 'cash' as const, receivedText: '850', subtotal: 899, delivery: 0, total: 899, received: 850, change: 0, missing: 0, canSubmit: true, message: '', hasItems: true, amountsValid: true }

  it('el vuelto se compara contra lo que se cobra, no contra el total', () => {
    render(<CheckoutAccountingSummary checkout={{ ...checkout, payable: 850, rounding: -49 }} />)
    const summary = screen.getByLabelText('Resumen contable de la venta')
    expect(summary).toHaveTextContent('Redondeo de efectivo− $49')
    // «A cobrar en efectivo» es la cifra grande del pie: no se repite en el resumen.
    expect(summary).not.toHaveTextContent('A cobrar en efectivo')
    expect(summary).toHaveTextContent('VueltoPago exacto · Sin vuelto')
  })

  it('muestra una línea compacta de impuestos: incluido informativo o excluido que suma', () => {
    const accounting = { gross: 899, discount: 0, net: 899 }
    const { rerender } = render(<CheckoutAccountingSummary checkout={checkout} accounting={{ ...accounting, tax: { label: 'INC 8%', amount: 66.59, included: true } }} />)
    const summary = screen.getByLabelText('Resumen contable de la venta')
    expect(summary).toHaveTextContent('Incluye INC 8%$66.59')
    rerender(<CheckoutAccountingSummary checkout={checkout} accounting={{ ...accounting, tax: { label: 'impuestos', amount: 190, included: false } }} />)
    expect(summary).toHaveTextContent('+ Impuestos$190')
    rerender(<CheckoutAccountingSummary checkout={checkout} accounting={{ ...accounting, tax: { label: 'INC 8%', amount: 0, included: true } }} />)
    expect(summary).not.toHaveTextContent('Incluye')
  })

  it('sin redondeo no agrega líneas', () => {
    render(<CheckoutAccountingSummary checkout={{ ...checkout, total: 900, subtotal: 900, received: 1000, change: 100 }} />)
    expect(screen.queryByText('Redondeo de efectivo')).not.toBeInTheDocument()
  })
})
