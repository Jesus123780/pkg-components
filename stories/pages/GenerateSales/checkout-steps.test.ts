import { checkoutSteps } from './checkout-steps'

const applicable = ['payment', 'delivery', 'cash-received', 'confirmation'] as const

describe('checkoutSteps', () => {
  it('la acción requerida marca el paso actual; los anteriores están hechos', () => {
    expect(checkoutSteps({ applicable: [...applicable], current: 'cash-received', canSubmit: false }).map(s => [s.target, s.state])).toEqual([
      ['payment', 'done'], ['delivery', 'done'], ['cash-received', 'current'], ['confirmation', 'pending']
    ])
  })

  it('lista para registrar: todo hecho', () => {
    expect(checkoutSteps({ applicable: [...applicable], current: null, canSubmit: true }).every(s => s.state === 'done')).toBe(true)
  })

  it('un requisito fuera de la lista habitual (caja, recuperación) aparece si es el actual', () => {
    expect(checkoutSteps({ applicable: ['payment'], current: 'cash-session', canSubmit: false }).map(s => [s.target, s.state])).toEqual([
      ['cash-session', 'current'], ['payment', 'pending']
    ])
  })

  it('sin acción y sin poder registrar: nada se da por hecho', () => {
    expect(checkoutSteps({ applicable: [...applicable], current: null, canSubmit: false }).every(s => s.state === 'pending')).toBe(true)
  })
})
