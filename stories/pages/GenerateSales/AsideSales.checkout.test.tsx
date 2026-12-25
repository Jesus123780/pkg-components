import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'

jest.mock('../../molecules', () => {
  const Pass = ({ children }: { children?: React.ReactNode }): React.ReactElement => <div>{children}</div>
  return {
    AmountInput: () => null,
    PaymentMethods: ({ layout }: { layout?: string }): React.ReactElement => <div data-layout={layout}>medios</div>,
    NewSelect: () => null,
    OrderDiscount: () => null,
    LateralModal: Pass,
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
/** Orden en el documento: a antes que b. */
const before = (a: HTMLElement, b: HTMLElement): boolean => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)

describe('AsideSales: checkout adaptado (fase 4)', () => {
  const methods = (n: number): Array<{ id: string, name: string }> => Array.from({ length: n }, (_, i) => ({ id: `m${i}`, name: `Medio ${i}` }))

  it('F-07: hasta 4 medios de pago se muestran en grilla', () => {
    const { container } = mount({ paymentMethods: methods(4) })
    expect(container.querySelector('[data-layout="grid"]')).not.toBeNull()
  })

  it('F-07: con más de 4 medios de pago vuelve el carrusel', () => {
    const { container } = mount({ paymentMethods: methods(5) })
    expect(container.querySelector('[data-layout="carousel"]')).not.toBeNull()
    expect(container.querySelector('[data-layout="grid"]')).toBeNull()
  })

  it('mientras se consultan los medios de pago muestra tarjetas de relleno, no el aviso de "no hay"', () => {
    const { container } = mount({ paymentMethods: [], paymentMethodsLoading: true })
    expect(screen.getByText('Cargando medios de pago…')).toBeTruthy()
    expect(screen.queryByText('No hay medios de pago disponibles todavía.')).toBeNull()
    expect(container.querySelector('[data-layout]')).toBeNull()
  })

  it('al llegar los medios de pago el relleno desaparece', () => {
    const { container } = mount({ paymentMethods: methods(2), paymentMethodsLoading: true })
    expect(screen.queryByText('Cargando medios de pago…')).toBeNull()
    expect(container.querySelector('[data-layout="grid"]')).not.toBeNull()
  })

  it('PAY-5: tarjeta/transferencia muestra el campo de referencia (opcional) en el checkout', () => {
    const onChange = jest.fn()
    mount({ authorizationReference: { value: '', visible: true, onChange } })
    fireEvent.change(screen.getByRole('textbox', { name: 'Referencia de autorización (opcional)' }), { target: { value: 'AUT-123' } })
    expect(onChange).toHaveBeenCalledWith('AUT-123')
  })

  it('PAY-5: efectivo no muestra el campo', () => {
    mount({ authorizationReference: { value: '', visible: false, onChange: jest.fn() } })
    expect(screen.queryByRole('textbox', { name: 'Referencia de autorización (opcional)' })).toBeNull()
  })

  it('F-06: caja sin bloqueo va al final (no compite con el cobro)', () => {
    mount({ cashSectionRequired: false })
    expect(before(screen.getByRole('region', { name: 'Descuento' }), screen.getByRole('region', { name: 'Caja del turno' }))).toBe(true)
  })

  it('F-06: caja que bloquea el cobro sube junto al medio de pago', () => {
    mount({ cashSectionRequired: true })
    expect(before(screen.getByRole('region', { name: 'Caja del turno' }), screen.getByRole('region', { name: 'Entrega' }))).toBe(true)
    expect(screen.getAllByRole('region', { name: 'Caja del turno' })).toHaveLength(1)
  })

  it('F-06: al alternar si la caja bloquea, el nodo se mueve sin remontarse (conserva lo escrito)', () => {
    const cashSection = <input aria-label='Monto de apertura' defaultValue='' />
    const props = { openAside: true, cashCheckout: checkout(25000), onCashReceivedChange: jest.fn(), values: {}, paymentMethods: [], cashSection }
    const view = (required: boolean): React.ReactElement => <AsideSales {...({ ...props, cashSectionRequired: required } as unknown as React.ComponentProps<typeof AsideSales>)} />
    const { rerender } = render(view(true))
    const region = screen.getByRole('region', { name: 'Caja del turno' })
    const input = screen.getByLabelText<HTMLInputElement>('Monto de apertura')
    fireEvent.change(input, { target: { value: '50000' } })

    rerender(view(false))
    expect(screen.getByRole('region', { name: 'Caja del turno' })).toBe(region)
    expect(screen.getByLabelText('Monto de apertura')).toBe(input)
    expect(input.value).toBe('50000')
    expect(before(screen.getByRole('region', { name: 'Descuento' }), region)).toBe(true)

    rerender(view(true))
    expect(screen.getByRole('region', { name: 'Caja del turno' })).toBe(region)
    expect(input.value).toBe('50000')
    expect(before(region, screen.getByRole('region', { name: 'Entrega' }))).toBe(true)
  })

  it('el total es un grupo con nombre y el importe se anuncia al cambiar', () => {
    mount({ cashCheckout: checkout(100000000) })
    const total = screen.getByRole('group', { name: 'Total a cobrar en POS' })
    expect(total).toHaveTextContent('$100000000')
    expect(total.querySelector('strong')).toHaveAttribute('aria-live', 'polite')
  })
})

describe('AsideSales: foco (WCAG 2.4.3)', () => {
  let raf: jest.SpyInstance
  let opener: HTMLButtonElement | null = null
  beforeEach(() => {
    raf = jest.spyOn(window, 'requestAnimationFrame').mockImplementation(cb => { cb(performance.now()); return 0 })
  })
  // Se restaura aunque una aserción falle: no contamina otros tests.
  afterEach(() => {
    raf.mockRestore()
    opener?.remove()
    opener = null
  })

  it('al abrir enfoca el cobro pendiente antes que el medio de pago', () => {
    mount({ recoverySection: <button type='button'>Verificar cobro anterior</button> })
    expect(screen.getByRole('button', { name: 'Verificar cobro anterior' })).toHaveFocus()
  })

  it('al cerrar devuelve el foco a quien lo abrió', () => {
    opener = document.createElement('button')
    document.body.appendChild(opener)
    opener.focus()
    const { rerender } = mount({ openAside: false })
    rerender(<AsideSales {...({ openAside: true, cashCheckout: checkout(1000), onCashReceivedChange: jest.fn(), values: {}, paymentMethods: [] } as unknown as React.ComponentProps<typeof AsideSales>)} />)
    rerender(<AsideSales {...({ openAside: false, cashCheckout: checkout(1000), onCashReceivedChange: jest.fn(), values: {}, paymentMethods: [] } as unknown as React.ComponentProps<typeof AsideSales>)} />)
    expect(opener).toHaveFocus()
  })
})

describe('customerSection', () => {
  it('se muestra bajo el cliente elegido y no aparece sin cliente', () => {
    const section = <p>Factura a nombre de Ana</p>
    const { unmount } = mount({ customerSection: section })
    expect(screen.queryByText('Factura a nombre de Ana')).not.toBeInTheDocument()
    unmount()
    mount({ customerSection: section, values: { cliId: 'c-1' } })
    expect(screen.getByText('Factura a nombre de Ana')).toBeInTheDocument()
  })
})
