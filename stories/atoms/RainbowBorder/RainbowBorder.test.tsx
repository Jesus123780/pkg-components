import { act, createEvent, fireEvent, render, screen } from '@testing-library/react'

import { planSparkles, RainbowBorder, type RainbowBorderOptions } from './index'
import { SPARKLE_PALETTE } from './sparkles'

const box = (): HTMLElement => screen.getByText('contenido').closest('[data-rainbow]') as HTMLElement
const view = (options: RainbowBorderOptions): { rerender: (next: RainbowBorderOptions) => void } => {
  const result = render(<RainbowBorder {...options}><span>contenido</span></RainbowBorder>)
  return { rerender: next => { result.rerender(<RainbowBorder {...next}><span>contenido</span></RainbowBorder>) } }
}
// The stroke's end of a burst, as the browser reports it (CSS Modules hash the name, the stem stays).
// jsdom ignores animationName in the event init: set it on the event.
const animationEnd = (target: HTMLElement, animationName: string): void => {
  const event = createEvent.animationEnd(target)
  Object.defineProperty(event, 'animationName', { value: animationName })
  fireEvent(target, event)
}
const endBurst = (): void => { animationEnd(box(), 'styles_rbRingDoneA__x1') }

describe('RainbowBorder', () => {
  afterEach(() => { jest.useRealTimers() })

  it('selección y procesamiento: activos mientras dura el estado; al salir vuelve el borde original', () => {
    const { rerender } = view({ active: true, variant: 'selection' })
    expect(box()).toHaveAttribute('data-rainbow', 'select')
    expect(box().style.getPropertyValue('--rb-duration')).toBe('1100ms')
    rerender({ active: true, variant: 'processing' })
    expect(box()).toHaveAttribute('data-rainbow', 'process')
    expect(box().style.getPropertyValue('--rb-duration')).toBe('2500ms')
    rerender({ active: false, variant: 'processing' })
    expect(box()).toHaveAttribute('data-rainbow', 'off')
  })

  it('éxito: se ejecuta una sola vez por evento y avisa al terminar', () => {
    const onComplete = jest.fn()
    const { rerender } = view({ active: true, variant: 'success', trigger: 'evt-1', onComplete })
    expect(box().getAttribute('data-rainbow')).toMatch(/^success-/)
    endBurst()
    expect(box()).toHaveAttribute('data-rainbow', 'off')
    expect(onComplete).toHaveBeenCalledTimes(1)

    // Re-render with the same event: nothing plays again.
    rerender({ active: true, variant: 'success', trigger: 'evt-1', onComplete, intensity: 'vivid' })
    expect(box()).toHaveAttribute('data-rainbow', 'off')

    // A new confirmed event plays again, with the other animation name so the browser restarts it.
    rerender({ active: true, variant: 'success', trigger: 'evt-2', onComplete })
    expect(box()).toHaveAttribute('data-rainbow', 'success-b')
  })

  it('ignora el fin de animaciones de los hijos', () => {
    view({ active: true, variant: 'success' })
    animationEnd(screen.getByText('contenido'), 'styles_rbRingDoneA__x1')
    animationEnd(box(), 'styles_rbSpin__x1') // the rotation ending is not the end of the burst
    expect(box().getAttribute('data-rainbow')).toMatch(/^success-/)
  })

  it('error: desactivar interrumpe al instante, sin dar por completado', () => {
    const onComplete = jest.fn()
    const { rerender } = view({ active: true, variant: 'success', onComplete })
    rerender({ active: false, variant: 'success', onComplete })
    expect(box()).toHaveAttribute('data-rainbow', 'off')
    expect(onComplete).not.toHaveBeenCalled()
  })

  it('si el navegador no emite animationend (pestaña oculta), un temporizador lo termina', () => {
    jest.useFakeTimers()
    const onComplete = jest.fn()
    view({ active: true, variant: 'success', duration: 1000, onComplete })
    act(() => { jest.advanceTimersByTime(1300) })
    expect(box()).toHaveAttribute('data-rainbow', 'off')
    expect(onComplete).toHaveBeenCalledTimes(1)
  })

  it('no altera el contenido ni los atributos de accesibilidad del host', () => {
    render(<RainbowBorder active variant="processing" aria-busy="true" role="status" thickness={2} radius="8px"><span>contenido</span></RainbowBorder>)
    const host = screen.getByRole('status')
    expect(host).toHaveAttribute('aria-busy', 'true')
    expect(host).toHaveTextContent('contenido')
    expect(host.style.getPropertyValue('--rb-thickness')).toBe('2px')
    expect(host.style.borderRadius).toBe('8px')
  })
})

describe('RainbowBorder · destellos', () => {
  const rect = { x: 0, y: 0, left: 100, top: 50, right: 420, bottom: 150, width: 320, height: 100, toJSON: () => ({}) }
  beforeEach(() => { jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(rect as DOMRect) })
  afterEach(() => { jest.restoreAllMocks(); document.body.innerHTML = '' })
  const particles = (): Element[] => Array.from(document.body.querySelectorAll('[data-shape]'))

  it('el plan respeta tamaños, recorrido, duración, retraso y colores del degradado', () => {
    const specs = planSparkles(200, rect, 'vivid')
    expect(specs).toHaveLength(200)
    for (const s of specs) {
      expect(s.size).toBeGreaterThanOrEqual(6)
      expect(s.size).toBeLessThanOrEqual(22)
      expect(Math.hypot(s.dx, s.dy)).toBeGreaterThanOrEqual(9.99)
      expect(Math.hypot(s.dx, s.dy)).toBeLessThanOrEqual(30.01)
      expect(s.duration).toBeGreaterThanOrEqual(600)
      expect(s.duration).toBeLessThanOrEqual(900)
      expect(s.delay).toBeLessThanOrEqual(450)
      expect(SPARKLE_PALETTE).toContain(s.color)
      // Born on the outline, moving outward.
      expect(s.x === 0 || s.x === rect.width || s.y === 0 || s.y === rect.height).toBe(true)
    }
    expect(new Set(specs.map(s => s.shape))).toEqual(new Set(['star', 'diamond', 'flash', 'dot']))
  })

  it('éxito: una sola ráfaga del tamaño pedido, en una capa aparte que no captura clics', () => {
    view({ active: true, variant: 'success', trigger: 1, sparkles: true, sparkleCount: 8 })
    expect(particles()).toHaveLength(8)
    const layer = particles()[0].parentElement as HTMLElement
    expect(layer.parentElement).toBe(document.body)
    expect(layer).toHaveAttribute('aria-hidden', 'true')
    expect(layer.style.left).toBe('100px')
  })

  it('selección: 3–5 por defecto según intensidad; sin `sparkles` no hay partículas', () => {
    const { rerender } = view({ active: true, variant: 'selection' })
    expect(particles()).toHaveLength(0)
    rerender({ active: false, variant: 'selection', sparkles: true, intensity: 'vivid' })
    rerender({ active: true, variant: 'selection', sparkles: true, intensity: 'vivid' })
    expect(particles()).toHaveLength(5)
  })

  it('error: desactivar elimina al instante los destellos en vuelo', () => {
    const { rerender } = view({ active: true, variant: 'success', trigger: 1, sparkles: true })
    expect(particles().length).toBeGreaterThan(0)
    rerender({ active: false, variant: 'success', trigger: 1, sparkles: true })
    expect(particles()).toHaveLength(0)
  })

  it('cada partícula se elimina al terminar su animación', () => {
    view({ active: true, variant: 'success', trigger: 1, sparkles: true, sparkleCount: 2 })
    particles().forEach(node => { fireEvent.animationEnd(node) })
    expect(particles()).toHaveLength(0)
    expect(document.body.querySelector('[aria-hidden="true"]')).toBeNull()
  })

  it('con movimiento reducido no se generan', () => {
    window.matchMedia = jest.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia
    view({ active: true, variant: 'success', trigger: 1, sparkles: true })
    expect(particles()).toHaveLength(0)
    delete (window as Partial<Window>).matchMedia
  })
})
