import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'

jest.mock('../../atoms', () => ({
  Icon: () => null,
  Button: jest.requireActual('../../atoms/Button').Button,
  Text: jest.requireActual('../../atoms/Text').Text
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
    expect(applied).toHaveTextContent('Redondeo aplicado · a favor del cliente− $49')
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
    expect(screen.getByRole('heading', { name: 'Ajuste por denominación' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Ajusta el cobro en efectivo a la moneda mínima de $50.')
    fireEvent.click(screen.getByRole('button', { name: 'Redondear a $850' }))
    expect(view.accept).toHaveBeenCalledTimes(1)
  })

  it('aceptado: no ocupa el pie', () => {
    const { container } = render(<CashRoundingNotice rounding={offer({ active: true })} compact />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('CashRoundingNotice con ambos sentidos', () => {
  const both = (patch: Partial<CashRoundingView> = {}): CashRoundingView => offer({
    direction: 'DOWN',
    options: [{ direction: 'DOWN', payable: 850, rounding: -49 }, { direction: 'UP', payable: 900, rounding: 1 }],
    ...patch
  })

  it('pendiente (pie): un botón por sentido, con quién se beneficia, y acepta el elegido', () => {
    const view = both()
    render(<CashRoundingNotice rounding={view} compact />)
    const group = screen.getByRole('group', { name: 'Sentido del redondeo' })
    const up = screen.getByRole('button', { name: 'Redondear a $900' })
    const down = screen.getByRole('button', { name: 'Redondear a $850' })
    expect(group).toContainElement(up)
    expect(group).toContainElement(down)
    expect(up).toHaveAccessibleDescription('A favor del comercio +$1 Más cercano')
    expect(down).toHaveAccessibleDescription('A favor del cliente −$49 Configurado')
    // Se resalta el sentido configurado en el comercio, no el más cercano.
    expect(down).toHaveAttribute('data-proposed', 'true')
    expect(up).toHaveAttribute('data-proposed', 'false')
    expect(view.accept).not.toHaveBeenCalled()
    fireEvent.click(up)
    expect(view.accept).toHaveBeenCalledWith('UP')
    fireEvent.click(down)
    expect(view.accept).toHaveBeenLastCalledWith('DOWN')
  })

  it('al cambiar el sentido configurado (hacia arriba) el resaltado pasa a esa opción', () => {
    const view = both({ direction: 'UP', payable: 900, rounding: 1, options: [{ direction: 'UP', payable: 900, rounding: 1 }, { direction: 'DOWN', payable: 850, rounding: -49 }] })
    const { rerender } = render(<CashRoundingNotice rounding={view} compact />)
    expect(screen.getByRole('button', { name: 'Redondear a $900' })).toHaveAttribute('data-proposed', 'true')
    expect(screen.getByRole('button', { name: 'Redondear a $900' })).toHaveAccessibleDescription('A favor del comercio +$1 Configurado Más cercano')
    expect(screen.getByRole('button', { name: 'Redondear a $850' })).toHaveAttribute('data-proposed', 'false')
    rerender(<CashRoundingNotice rounding={both()} compact />)
    expect(screen.getByRole('button', { name: 'Redondear a $850' })).toHaveAttribute('data-proposed', 'true')
    expect(screen.getByRole('button', { name: 'Redondear a $900' })).toHaveAttribute('data-proposed', 'false')
  })

  it('en caso de empate no destaca una alternativa', () => {
    render(<CashRoundingNotice compact rounding={both({
      total: 875,
      rounding: -25,
      options: [{ direction: 'DOWN', payable: 850, rounding: -25 }, { direction: 'UP', payable: 900, rounding: 25 }]
    })} />)
    expect(screen.queryByText('Más cercano')).toBeNull()
  })

  it('pendiente (grande): explica cada sentido con su importe y su diferencia', () => {
    render(<CashRoundingNotice rounding={both()} />)
    const choices = screen.getByLabelText('Opciones de redondeo')
    expect(choices).toHaveTextContent('A favor del clientecobra $850 (− $49)')
    expect(choices).toHaveTextContent('A favor del comerciocobra $900 (+ $1)')
  })

  it('aceptado hacia arriba: suma, dice que es a favor del comercio y permite cambiar de sentido', () => {
    const view = both({ active: true, direction: 'UP', payable: 900, rounding: 1 })
    render(<CashRoundingNotice rounding={view} />)
    const applied = screen.getByLabelText('Redondeo de efectivo aplicado')
    expect(applied).toHaveAttribute('data-direction', 'UP')
    expect(applied).toHaveTextContent('Redondeo aplicado · a favor del comercio+ $1')
    expect(applied).toHaveTextContent('El cliente paga $900 en efectivo.')
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar a $850 (a favor del cliente)' }))
    expect(view.accept).toHaveBeenCalledWith('DOWN')
  })

  it('una sola opción (hacia abajo daría $0): muestra el ajuste sin recomendación ni cambio', () => {
    const view = offer({ total: 30, payable: 50, rounding: 20, direction: 'UP', options: [{ direction: 'UP', payable: 50, rounding: 20 }] })
    const { rerender } = render(<CashRoundingNotice rounding={view} compact />)
    expect(screen.getAllByRole('button')).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Redondear a $50' })).toHaveAccessibleDescription('A favor del comercio +$20')
    expect(screen.queryByText('Más cercano')).toBeNull()
    rerender(<CashRoundingNotice rounding={{ ...view, active: true }} />)
    expect(screen.queryByRole('button', { name: /Cambiar a/ })).toBeNull()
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

  it('redondeo hacia arriba: suma y el vuelto se mide contra lo redondeado', () => {
    render(<CheckoutAccountingSummary checkout={{ ...checkout, receivedText: '1000', received: 1000, change: 100, payable: 900, rounding: 1 }} />)
    const summary = screen.getByLabelText('Resumen contable de la venta')
    expect(summary).toHaveTextContent('Redondeo de efectivo+ $1')
    expect(summary).toHaveTextContent('Vuelto$100')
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
