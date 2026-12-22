import React from 'react'
import { render, screen } from '@testing-library/react'

jest.mock('../../molecules', () => {
  const Pass = ({ children }: { children?: React.ReactNode }) => <div>{children}</div>
  return {
    AmountInput: () => null,
    PaymentMethods: () => null,
    NewSelect: () => null,
    OrderDiscount: () => null,
    LateralModal: Pass
  }
})
jest.mock('../../atoms', () => {
  const Pass = ({ children }: { children?: React.ReactNode }) => <div>{children}</div>
  return {
    Button: ({ children, onClick, disabled }: { children?: React.ReactNode, onClick?: () => void, disabled?: boolean }) =>
      <button type='button' onClick={onClick} disabled={disabled}>{children}</button>,
    Icon: () => null,
    Overline: Pass,
    Row: Pass,
    Text: Pass
  }
})
jest.mock('../../../utils', () => ({ getGlobalStyle: (token: string) => `var(${token})`, numberFormat: (value: number) => String(value) }))
jest.mock('../../../utils/numberLocale', () => ({ getCurrencySymbol: () => '$', getNumberSeparators: () => ({ decimal: ',', thousands: '.' }) }))
jest.mock('./checkout-accounting', () => ({ formatCheckoutMoney: (value: number) => `$${value}` }))
jest.mock('./CashPaymentFields', () => ({ CashPaymentFields: () => null }))

// eslint-disable-next-line import/first
import { AsideSales } from './AsideSales'
// eslint-disable-next-line import/first
import type { CashRoundingView } from './CashRoundingNotice'

const rounding = (active: boolean): CashRoundingView => ({
  message: 'El total $881,02 no se puede pagar exacto en efectivo',
  total: 881.02,
  payable: 850,
  rounding: -31.02,
  unit: 50,
  active,
  accept: jest.fn(),
  clear: jest.fn()
})
const checkout = {
  kind: 'cash' as const,
  receivedText: '',
  subtotal: 881.02,
  delivery: 0,
  total: 881.02,
  received: null,
  change: 0,
  missing: 0,
  canSubmit: false,
  message: 'El total $881,02 no se puede pagar exacto en efectivo',
  hasItems: true,
  amountsValid: true
}
const mount = (view: CashRoundingView): ReturnType<typeof render> => render(
  <AsideSales {...({ openAside: true, cashCheckout: checkout, cashRounding: view, onCashReceivedChange: jest.fn(), values: {}, paymentMethods: [] } as unknown as React.ComponentProps<typeof AsideSales>)} />
)

describe('AsideSales con redondeo pendiente', () => {
  it('el pie fijo muestra la acción para volver a aceptar (p. ej. tras aplicar un descuento)', () => {
    mount(rounding(false))
    expect(screen.getByRole('alert', { name: 'Redondeo de efectivo pendiente' })).toHaveTextContent('$881.02 no se puede pagar exacto')
    expect(screen.getAllByRole('button', { name: 'Redondear a $850' })).toHaveLength(1)
  })

  it('aceptado: el pie no muestra el aviso', () => {
    mount(rounding(true))
    expect(screen.queryByRole('alert', { name: 'Redondeo de efectivo pendiente' })).toBeNull()
  })

  it('aceptado: la cifra grande es lo que se cobra y la venta registrada queda como referencia', () => {
    render(<AsideSales {...({ openAside: true, cashCheckout: { ...checkout, payable: 850, rounding: -31.02 }, cashRounding: rounding(true), onCashReceivedChange: jest.fn(), values: {}, paymentMethods: [] } as unknown as React.ComponentProps<typeof AsideSales>)} />)
    const due = screen.getByRole('group', { name: 'A cobrar en efectivo' })
    expect(due.querySelector('strong')).toHaveTextContent('$850')
    expect(due).toHaveTextContent('Venta registrada por $881.02')
    expect(screen.queryByRole('group', { name: 'Total a cobrar en POS' })).toBeNull()
  })
})
