import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'

jest.mock('../../molecules', () => {
  return {
    AmountInput: () => null,
    PaymentMethods: ({ layout }: { layout?: string }): React.ReactElement => <div data-layout={layout}>medios</div>,
    NewSelect: () => null,
    OrderDiscount: () => null,
    LateralModal: ({ children, style, resize }: { children?: React.ReactNode, style?: React.CSSProperties, resize?: { width: number, onResize: (w: number) => void, onResizeEnd?: (w: number) => void } }): React.ReactElement =>
      <div data-testid='lateral' data-width={String(style?.width)} data-resizable={resize !== undefined ? 'true' : 'false'}>
        {resize !== undefined && <button type='button' onClick={() => { resize.onResize(600); resize.onResizeEnd?.(600) }}>arrastrar a 600</button>}
        {children}
      </div>,
    InputHooks: ({ title, value, onChange }: { title: string, value: string, onChange: (e: { target: { value: string } }) => void }): React.ReactElement =>
      <input aria-label={title} value={value} onChange={event => { onChange({ target: { value: event.target.value } }) }} />
  }
})
jest.mock('../../atoms', () => {
  const Pass = ({ children }: { children?: React.ReactNode }): React.ReactElement => <div>{children}</div>
  return {
    Button: ({ children, onClick, disabled }: { children?: React.ReactNode, onClick?: () => void, disabled?: boolean }) =>
      <button type='button' onClick={onClick} disabled={disabled}>{children}</button>,
    Icon: () => null,
    Overline: ({ show, onClick }: { show?: boolean, onClick?: () => void }) => (show === true ? <button type='button' data-testid='fondo' onClick={onClick} /> : null),
    Row: Pass,
    Text: Pass
  }
})
jest.mock('../../../utils', () => ({ getGlobalStyle: (token: string) => `var(${token})`, numberFormat: (value: number) => String(value) }))
jest.mock('../../../utils/numberLocale', () => ({ getCurrencySymbol: () => '$', getNumberSeparators: () => ({ decimal: ',', thousands: '.' }) }))
jest.mock('./checkout-accounting', () => ({ formatCheckoutMoney: (value: number) => `$${value}` }))
jest.mock('./CashPaymentFields', () => ({ CashPaymentFields: () => null }))

// eslint-disable-next-line import/first
jest.mock('./CheckoutDisclosure', () => ({
  CheckoutDisclosure: ({ title, children }: { title: string, children?: React.ReactNode }): React.ReactElement => <section aria-label={title}>{children}</section>
}))

// eslint-disable-next-line import/first
import { AsideSales } from './AsideSales'

const checkout = (total: number): Record<string, unknown> => ({
  kind: 'cash' as const,
  receivedText: '',
  subtotal: total,
  delivery: 0,
  total,
  received: null,
  change: 0,
  missing: 0,
  canSubmit: false,
  message: '',
  hasItems: true,
  amountsValid: true
})
const mount = (props: Record<string, unknown> = {}): ReturnType<typeof render> => render(
  <AsideSales {...({ openAside: true, cashCheckout: checkout(25000), onCashReceivedChange: jest.fn(), values: {}, paymentMethods: [], cashSection: <p>panel de caja</p>, ...props } as unknown as React.ComponentProps<typeof AsideSales>)} />
)

describe('AsideSales: toque en el fondo', () => {
  afterEach(() => { jest.restoreAllMocks() })

  it('el segundo toque de un doble toque en «Cobrar» no cierra el panel recién abierto', () => {
    const handleOpenAside = jest.fn()
    const now = jest.spyOn(Date, 'now').mockReturnValue(10_000)
    mount({ overline: true, handleOpenAside })
    now.mockReturnValue(10_200)
    fireEvent.click(screen.getByTestId('fondo'))
    expect(handleOpenAside).not.toHaveBeenCalled()
  })

  it('pasado el lapso de guarda, tocar el fondo cierra el panel como siempre', () => {
    const handleOpenAside = jest.fn()
    const now = jest.spyOn(Date, 'now').mockReturnValue(10_000)
    mount({ overline: true, handleOpenAside })
    now.mockReturnValue(10_600)
    fireEvent.click(screen.getByTestId('fondo'))
    expect(handleOpenAside).toHaveBeenCalledWith(false)
  })

  it('con la venta enviándose el fondo no cierra', () => {
    const handleOpenAside = jest.fn()
    const now = jest.spyOn(Date, 'now').mockReturnValue(10_000)
    mount({ overline: true, handleOpenAside, isSubmittingSale: true })
    now.mockReturnValue(20_000)
    fireEvent.click(screen.getByTestId('fondo'))
    expect(handleOpenAside).not.toHaveBeenCalled()
  })
})
