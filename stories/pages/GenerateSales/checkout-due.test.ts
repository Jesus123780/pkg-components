import type { CashCheckoutView } from './CashPaymentFields'
import { hasDueAdjustments, resolveCheckoutDue } from './checkout-due'

const cash = (overrides: Partial<CashCheckoutView> = {}): CashCheckoutView => ({
  kind: 'cash', receivedText: '', subtotal: 100.5, delivery: 0, tip: 0, total: 100.5, received: null,
  payable: 100.5, rounding: 0, change: 0, missing: 0, canSubmit: false, message: '', hasItems: true, amountsValid: true,
  ...overrides
})
const sum = (lines: Array<{ amount: number }>): number => Math.round(lines.reduce((acc, l) => acc + l.amount * 100, 0)) / 100

describe('resolveCheckoutDue', () => {
  it('sin importes válidos o sin productos: null (se conserva el total anterior)', () => {
    expect(resolveCheckoutDue(undefined)).toBeNull()
    expect(resolveCheckoutDue(cash({ amountsValid: false }))).toBeNull()
    expect(resolveCheckoutDue(cash({ hasItems: false }))).toBeNull()
  })

  it('solo mercancía: «A cobrar» el total, sin desglose', () => {
    const due = resolveCheckoutDue(cash())!
    expect(due).toMatchObject({ title: 'A cobrar', amount: 100.5, rounded: false })
    expect(hasDueAdjustments(due)).toBe(false)
  })

  it('redondeo aceptado en efectivo: cobra payable y la venta sigue por el total', () => {
    const due = resolveCheckoutDue(cash({ payable: 100, rounding: -0.5 }))!
    expect(due).toMatchObject({ title: 'A cobrar en efectivo', amount: 100, saleTotal: 100.5, rounded: true })
    expect(due.lines.map(l => l.key)).toEqual(['merchandise', 'rounding'])
    expect(sum(due.lines)).toBe(due.amount)
  })

  it('redondeo hacia arriba (a favor del comercio): suma y se cobra lo redondeado', () => {
    const due = resolveCheckoutDue(cash({ payable: 101, rounding: 0.5 }))!
    expect(due).toMatchObject({ title: 'A cobrar en efectivo', amount: 101, saleTotal: 100.5, rounded: true })
    expect(due.lines.find(l => l.key === 'rounding')).toMatchObject({ amount: 0.5 })
  })

  it('redondeo fuera de efectivo no aplica', () => {
    const due = resolveCheckoutDue(cash({ kind: 'non-cash', payable: 100, rounding: -0.5 }))!
    expect(due).toMatchObject({ amount: 100.5, rounded: false })
  })

  it('domicilio, propina, redondeo y descuento: el desglose suma exactamente lo que se cobra', () => {
    const due = resolveCheckoutDue(cash({ subtotal: 18000.3, delivery: 5000, tip: 1800, total: 24800.3, payable: 24800, rounding: -0.3 }), 2000)!
    expect(due.lines.map(l => l.label)).toEqual(['Mercancía', 'Domicilio', 'Propina', 'Redondeo'])
    expect(sum(due.lines)).toBe(24800)
    expect(due.discount).toBe(2000)
    expect(hasDueAdjustments(due)).toBe(true)
  })

  it('solo descuento: muestra desglose informativo sin volver a restarlo', () => {
    const due = resolveCheckoutDue(cash({ subtotal: 90, total: 90, payable: 90 }), 10)!
    expect(due.amount).toBe(90)
    expect(sum(due.lines)).toBe(90)
    expect(hasDueAdjustments(due)).toBe(true)
  })
})
