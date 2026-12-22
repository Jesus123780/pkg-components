import type { CheckoutActionTarget } from './checkout-accounting'

export type CheckoutStepState = 'done' | 'current' | 'pending'
export interface CheckoutStep { target: CheckoutActionTarget, label: string, state: CheckoutStepState }

/** Orden en que la guía resuelve los requisitos (mismo orden que resolveCheckoutAction del front). */
const ORDER: Array<{ target: CheckoutActionTarget, label: string }> = [
  { target: 'recovery', label: 'Verificar el cobro anterior' },
  { target: 'cash-session', label: 'Caja del turno abierta' },
  { target: 'payment', label: 'Medio de pago seleccionado' },
  { target: 'delivery', label: 'Entrega configurada' },
  { target: 'cash-received', label: 'Efectivo recibido' },
  { target: 'confirmation', label: 'Recepción del pago confirmada' }
]

/**
 * Lista de requisitos para la guía. No valida nada: la acción requerida que calcula el front (la misma
 * que habilita el botón) marca el paso actual; los anteriores quedan hechos y los siguientes pendientes.
 * @param input pasos que aplican a esta venta, acción requerida actual y si ya se puede registrar
 * @returns pasos en orden con su estado
 */
export function checkoutSteps (input: {
  applicable: CheckoutActionTarget[]
  current: CheckoutActionTarget | null
  canSubmit: boolean
}): CheckoutStep[] {
  const applicable = new Set<CheckoutActionTarget>(input.applicable)
  if (input.current !== null) applicable.add(input.current)
  const steps = ORDER.filter(step => applicable.has(step.target))
  const currentIndex = input.current !== null ? steps.findIndex(step => step.target === input.current) : -1
  return steps.map((step, index) => ({
    ...step,
    state: input.canSubmit || (currentIndex >= 0 && index < currentIndex)
      ? 'done'
      : index === currentIndex ? 'current' : 'pending'
  }))
}
