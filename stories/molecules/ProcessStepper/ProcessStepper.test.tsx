import React from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import '@testing-library/jest-dom'
import { setNumberLocale } from '../../../utils/numberLocale'
import { ProcessStepper, resolveActiveStepIndex, resolveStepperLayout } from './index'
import type { ProcessStep } from './index'

const steps: ProcessStep[] = [
  { id: 'select', label: 'Seleccionar productos', status: 'done' },
  { id: 'review', label: 'Revisar importes', description: 'Confirma el total a devolver', status: 'current' },
  { id: 'approve', label: 'Aprobación', status: 'blocked', reason: 'Requiere un supervisor con permiso de devoluciones.' },
  { id: 'settle', label: 'Reembolso', status: 'pending' }
]

const items = (): HTMLElement[] => within(screen.getByRole('list', { name: 'Progreso del proceso' })).getAllByRole('listitem')

afterEach(() => { setNumberLocale('es-CO') })

it('lista los pasos en un <ol> con su estado en texto y aria-current solo en el actual', () => {
  render(<ProcessStepper steps={steps} />)
  const list = screen.getByRole('list', { name: 'Progreso del proceso' })
  expect(list.tagName).toBe('OL')
  const [select, review, approve, settle] = items()
  expect(select).toHaveAttribute('data-status', 'done')
  expect(select).toHaveTextContent('(Completado)')
  expect(review).toHaveAttribute('aria-current', 'step')
  expect(review).toHaveTextContent('Confirma el total a devolver')
  expect(settle).toHaveTextContent('(Pendiente)')
  expect(settle).toHaveTextContent('4')
  expect(list.querySelectorAll('[aria-current]')).toHaveLength(1)
  expect(approve).not.toHaveAttribute('aria-current')
})

it('un paso bloqueado muestra el motivo visible, aria-disabled y lo enlaza como descripción', () => {
  render(<ProcessStepper steps={steps} />)
  const approve = items()[2]
  expect(approve).toHaveAttribute('aria-disabled', 'true')
  expect(within(approve).getByText('Requiere un supervisor con permiso de devoluciones.')).toBeVisible()
  expect(approve).toHaveAccessibleDescription('Requiere un supervisor con permiso de devoluciones.')
  expect(items()[3]).not.toHaveAttribute('aria-disabled')
})

it('un bloqueado sin motivo dice «Bloqueado» y no ignora el motivo en otros estados', () => {
  render(<ProcessStepper steps={[{ id: 'a', label: 'A', status: 'blocked', reason: '  ' }, { id: 'b', label: 'B', status: 'pending', reason: 'No aplica' }]} />)
  const [a, b] = items()
  expect(within(a).getAllByText('Bloqueado').length).toBeGreaterThan(0)
  expect(a).not.toHaveAttribute('aria-describedby')
  expect(b).not.toHaveTextContent('No aplica')
})

it('onSelect solo convierte en botón los pasos completados o actuales', () => {
  const onSelect = jest.fn()
  render(<ProcessStepper steps={steps} onSelect={onSelect} />)
  const [select, review, approve, settle] = items()
  fireEvent.click(within(select).getByRole('button'))
  fireEvent.click(within(review).getByRole('button'))
  expect(onSelect.mock.calls).toEqual([['select'], ['review']])
  expect(within(approve).queryByRole('button')).toBeNull()
  expect(within(settle).queryByRole('button')).toBeNull()
})

it('sin onSelect ningún paso es interactivo', () => {
  render(<ProcessStepper steps={steps} />)
  expect(within(screen.getByRole('list', { name: 'Progreso del proceso' })).queryAllByRole('button')).toHaveLength(0)
})

it('el resumen compacto dice «Paso N de M · etiqueta» y despliega la lista completa', () => {
  render(<ProcessStepper steps={steps} compactBelow={Number.POSITIVE_INFINITY} ariaLabel='Progreso de la devolución' />)
  const list = screen.getByRole('list', { name: 'Progreso de la devolución' })
  const inner = list.parentElement
  expect(inner).toHaveAttribute('data-layout', 'compact')
  expect(screen.getByText('Paso 2 de 4 · Revisar importes')).toBeInTheDocument()
  const toggle = screen.getByRole('button', { name: 'Ver todos los pasos' })
  expect(toggle).toHaveAttribute('aria-controls', list.id)
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(inner).toHaveAttribute('data-expanded', 'false')
  fireEvent.click(toggle)
  expect(screen.getByRole('button', { name: 'Ocultar pasos' })).toHaveAttribute('aria-expanded', 'true')
  expect(inner).toHaveAttribute('data-expanded', 'true')
})

it('el resumen apunta al primer bloqueado si no hay actual, y cuenta completados cuando todo terminó', () => {
  const { rerender } = render(<ProcessStepper steps={[{ id: 'a', label: 'A', status: 'done' }, { id: 'b', label: 'Aprobar', status: 'blocked' }]} compactBelow={Number.POSITIVE_INFINITY} />)
  expect(screen.getByText(/^Paso 2 de 2 · Aprobar/)).toHaveTextContent('Paso 2 de 2 · Aprobar · Bloqueado')
  rerender(<ProcessStepper steps={[{ id: 'a', label: 'A', status: 'done' }, { id: 'b', label: 'B', status: 'done' }]} compactBelow={Number.POSITIVE_INFINITY} />)
  expect(screen.getByText('2 de 2 pasos completados')).toBeInTheDocument()
})

it('formatea los números del resumen con el formato de la tienda', () => {
  setNumberLocale('en-US')
  const many: ProcessStep[] = Array.from({ length: 1200 }, (_, index) => ({ id: `s${index}`, label: `S${index}`, status: index === 1099 ? 'current' : index < 1099 ? 'done' : 'pending' }))
  render(<ProcessStepper steps={many} compactBelow={Number.POSITIVE_INFINITY} />)
  expect(screen.getByText('Paso 1,100 de 1,200 · S1099')).toBeInTheDocument()
})

it('resuelve el paso activo y el layout según el umbral', () => {
  expect(resolveActiveStepIndex(steps)).toBe(1)
  expect(resolveActiveStepIndex([{ id: 'a', label: 'A', status: 'pending' }, { id: 'b', label: 'B', status: 'blocked' }])).toBe(1)
  expect(resolveActiveStepIndex([{ id: 'a', label: 'A', status: 'done' }, { id: 'b', label: 'B', status: 'pending' }])).toBe(1)
  expect(resolveActiveStepIndex([])).toBe(-1)
  expect(resolveStepperLayout(undefined, 300)).toBe('auto')
  expect(resolveStepperLayout(0, 300)).toBe('full')
  expect(resolveStepperLayout(Number.POSITIVE_INFINITY, 2000)).toBe('compact')
  expect(resolveStepperLayout(560, null)).toBe('auto')
  expect(resolveStepperLayout(560, 559)).toBe('compact')
  expect(resolveStepperLayout(560, 560)).toBe('full')
})

it('sin compactBelow deja el cambio a la container query; con 0 fuerza la lista completa', () => {
  const { rerender } = render(<ProcessStepper steps={steps} />)
  expect(screen.getByRole('list').parentElement).toHaveAttribute('data-layout', 'auto')
  rerender(<ProcessStepper steps={steps} compactBelow={0} />)
  expect(screen.getByRole('list').parentElement).toHaveAttribute('data-layout', 'full')
})

it('con un umbral numérico mide el contenedor con ResizeObserver', () => {
  let notify: ResizeObserverCallback = () => {}
  const disconnect = jest.fn()
  const original = (globalThis as { ResizeObserver?: unknown }).ResizeObserver
  ;(globalThis as { ResizeObserver?: unknown }).ResizeObserver = class {
    constructor (callback: ResizeObserverCallback) { notify = callback }
    observe (): void {}
    disconnect (): void { disconnect() }
  }
  try {
    const { unmount } = render(<ProcessStepper steps={steps} compactBelow={560} />)
    const inner = (): HTMLElement | null => screen.getByRole('list').parentElement
    expect(inner()).toHaveAttribute('data-layout', 'auto')
    const resize = (width: number): void => {
      act(() => { notify([{ contentRect: { width } } as unknown as ResizeObserverEntry], {} as unknown as ResizeObserver) })
    }
    resize(400)
    expect(inner()).toHaveAttribute('data-layout', 'compact')
    resize(800)
    expect(inner()).toHaveAttribute('data-layout', 'full')
    unmount()
    expect(disconnect).toHaveBeenCalled()
  } finally {
    ;(globalThis as { ResizeObserver?: unknown }).ResizeObserver = original
  }
})

it('selectable abre un pendiente alcanzable, cierra un completado y nunca abre un bloqueado', () => {
  const onSelect = jest.fn()
  const { container } = render(<ProcessStepper density='compact' onSelect={onSelect} steps={[
    { id: 'a', label: 'A', status: 'done', selectable: false },
    { id: 'b', label: 'B', status: 'pending', selectable: true },
    { id: 'c', label: 'C', status: 'blocked', reason: 'Falta algo', selectable: true }
  ]} />)
  const [a, b, c] = items()
  expect(within(a).queryByRole('button')).toBeNull()
  expect(within(c).queryByRole('button')).toBeNull()
  fireEvent.click(within(b).getByRole('button'))
  expect(onSelect.mock.calls).toEqual([['b']])
  expect(container.querySelector('[data-density="compact"]')).not.toBeNull()
})
