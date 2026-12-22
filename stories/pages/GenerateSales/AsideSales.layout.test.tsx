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

/** El elemento, o un fallo claro si no existe. */
const must = <T,>(value: T | null): T => {
  if (value === null) throw new Error('No existe el elemento')
  return value
}

describe('AsideSales: ancho y modo del panel', () => {
  beforeEach(() => { Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1366 }) })

  it('por defecto: compacto (420 px), modo clásico y redimensionable', () => {
    mount()
    const lateral = screen.getByTestId('lateral')
    expect(lateral).toHaveAttribute('data-width', '420px')
    expect(lateral).toHaveAttribute('data-resizable', 'true')
    expect(screen.getByRole('button', { name: 'Ágil' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.queryByRole('button', { name: 'Restablecer tamaño' })).toBeNull()
  })

  it('expandir y contraer persisten el ancho; restablecer vuelve al por defecto', () => {
    const onLayoutChange = jest.fn()
    mount({ onLayoutChange })
    fireEvent.click(screen.getByRole('button', { name: 'Expandir panel' }))
    expect(onLayoutChange).toHaveBeenLastCalledWith({ width: 847, mode: 'classic' })
    expect(screen.getByTestId('lateral')).toHaveAttribute('data-width', '847px')
    fireEvent.click(screen.getByRole('button', { name: 'Contraer panel' }))
    expect(onLayoutChange).toHaveBeenLastCalledWith({ width: 420, mode: 'classic' })
    fireEvent.click(screen.getByRole('button', { name: 'Restablecer tamaño' }))
    expect(onLayoutChange).toHaveBeenLastCalledWith({ width: null, mode: 'classic' })
  })

  it('el arrastre del borde cambia el ancho y se guarda al soltar', () => {
    const onLayoutChange = jest.fn()
    mount({ onLayoutChange })
    fireEvent.click(screen.getByRole('button', { name: 'arrastrar a 600' }))
    expect(screen.getByTestId('lateral')).toHaveAttribute('data-width', '600px')
    expect(onLayoutChange).toHaveBeenCalledWith({ width: 600, mode: 'classic' })
  })

  it('modo ágil: el efectivo recibido sube justo después del medio de pago, sin perder el valor del hook', () => {
    const onLayoutChange = jest.fn()
    const { container } = mount({ onLayoutChange })
    const cashBefore = must(container.querySelector<HTMLElement>('[data-checkout-target="cash-received"]'))
    expect(before(must(container.querySelector<HTMLElement>('[data-checkout-target="delivery"]')), cashBefore)).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Ágil' }))
    expect(onLayoutChange).toHaveBeenLastCalledWith({ width: null, mode: 'agile' })
    const cash = must(container.querySelector<HTMLElement>('[data-checkout-target="cash-received"]'))
    expect(before(must(container.querySelector<HTMLElement>('[data-checkout-target="payment"]')), cash)).toBe(true)
    expect(before(cash, must(container.querySelector<HTMLElement>('[data-checkout-target="delivery"]')))).toBe(true)
    expect(container.querySelectorAll('[data-checkout-target="cash-received"]')).toHaveLength(1)
  })

  it('respeta la preferencia recibida', () => {
    mount({ layout: { width: 900, mode: 'agile' } })
    expect(screen.getByTestId('lateral')).toHaveAttribute('data-width', '900px')
    expect(screen.getByRole('button', { name: 'Ágil' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Contraer panel' })).toBeTruthy()
  })

  it('móvil: pantalla completa, sin redimensionar ni expandir', () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 })
    mount({ layout: { width: 900, mode: 'classic' } })
    expect(screen.getByTestId('lateral')).toHaveAttribute('data-width', '390px')
    expect(screen.getByTestId('lateral')).toHaveAttribute('data-resizable', 'false')
    expect(screen.queryByRole('button', { name: /Expandir|Contraer/ })).toBeNull()
  })
})

describe('AsideSales: entrega compacta y guía', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1366 })
    // El modal de entrega se monta en #portal (fuera del contexto de apilamiento del POS).
    const portal = document.createElement('div')
    portal.id = 'portal'
    document.body.appendChild(portal)
  })
  afterEach(() => { document.getElementById('portal')?.remove() })

  it('entrega configurada: una fila con «Editar» que abre el formulario en un modal', () => {
    mount({ deliverySectionSummary: 'Recoger en tienda', deliverySection: <p>formulario de entrega</p> })
    const row = screen.getByRole('region', { name: 'Entrega' })
    expect(row).toHaveTextContent('Recoger en tienda')
    expect(screen.queryByText('formulario de entrega')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Editar' }))
    expect(screen.getByText('formulario de entrega')).toBeTruthy()
  })

  it('la guía abre el modal de entrega cuando ese es el requisito pendiente', () => {
    mount({ deliverySectionRequired: true, deliverySection: <p>formulario de entrega</p>, requiredAction: { target: 'delivery', label: 'Completa los datos de entrega', message: 'Confirma la modalidad de entrega' } })
    expect(screen.getByRole('button', { name: 'Configurar' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Completa los datos de entrega/ }))
    expect(screen.getByText('formulario de entrega')).toBeTruthy()
  })

  it('la guía muestra qué falta con los estados de la acción requerida', () => {
    mount({ paymentKind: 'cash', requiredAction: { target: 'cash-received', label: 'Ingresa el efectivo recibido', message: 'Ingresa el efectivo recibido.' } })
    const toggle = screen.getByRole('button', { name: '2/4' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(toggle)
    const list = screen.getByRole('list', { name: 'Requisitos para registrar la venta' })
    expect(list).toHaveTextContent('Medio de pago seleccionado (hecho)')
    expect(list).toHaveTextContent('Efectivo recibido (pendiente ahora)')
    expect(list).toHaveTextContent('Recepción del pago confirmada (pendiente)')
  })
})
