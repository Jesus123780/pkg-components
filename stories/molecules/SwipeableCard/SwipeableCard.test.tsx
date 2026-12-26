import React, { createRef, useState } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, jest } from '@jest/globals'
import {
  SwipeableCard,
  type SwipeableCardHandle,
  type SwipeableCardProps,
  type SwipeSide
} from './index'

// Some jsdom versions do not implement PointerEvent. Keep tests portable.
beforeAll(() => {
  if (typeof window.PointerEvent !== 'undefined') return
  // Fábrica (no `class extends MouseEvent`): ts-jest compila a ES5 y no puede extender clases nativas.
  function MockPointerEvent (type: string, init: PointerEventInit = {}): MouseEvent {
    const event = new MouseEvent(type, init)
    Object.defineProperties(event, {
      pointerId: { value: init.pointerId ?? 1 },
      pointerType: { value: init.pointerType ?? 'mouse' },
      isPrimary: { value: init.isPrimary ?? true },
      buttons: { value: init.buttons ?? 0 }
    })
    return event
  }
  Object.defineProperty(window, 'PointerEvent', {
    configurable: true,
    value: MockPointerEvent
  })
})

const content = <div>Swipe me!</div>
const actions = <button type="button">Delete action</button>
const leftActions = <button type="button">Archive action</button>

const setup = (props: Partial<SwipeableCardProps> & React.RefAttributes<SwipeableCardHandle> = {}) => {
  const result = render(
    <SwipeableCard testId="card" rightActions={actions} {...props}>
      {props.children ?? content}
    </SwipeableCard>
  )
  const card = screen.getByTestId('card')
  const front = card.querySelector<HTMLElement>('[class*="frontContent"]')!
  return { ...result, card, front }
}

interface MoveOptions {
  x1?: number
  y1?: number
  x2?: number
  y2?: number
  pointerType?: 'mouse' | 'touch'
  cancel?: boolean
}

const drag = (target: Element, {
  x1 = 280,
  y1 = 120,
  x2 = 205,
  y2 = 120,
  pointerType = 'mouse',
  cancel = false
}: MoveOptions = {}): void => {
  // Como el navegador: el botón va pulsado (buttons: 1) hasta soltar.
  const pointer = { pointerId: 1, isPrimary: true, pointerType, button: 0, buttons: 1 }
  const released = { ...pointer, buttons: 0 }
  fireEvent.pointerDown(target, { ...pointer, clientX: x1, clientY: y1 })
  fireEvent.pointerMove(target, { ...pointer, clientX: x2, clientY: y2 })
  if (cancel) fireEvent.pointerCancel(target, { ...released, clientX: x2, clientY: y2 })
  else fireEvent.pointerUp(target, { ...released, clientX: x2, clientY: y2 })
}

afterEach(() => {
  jest.clearAllTimers()
  jest.useRealTimers()
  jest.restoreAllMocks()
})

describe('SwipeableCard • retrocompatibilidad', () => {
  it('renderiza hijos y botones de acciones sin alterarlos', () => {
    const { card } = setup()
    expect(screen.getByText('Swipe me!')).toBeTruthy()
    expect(screen.getByRole('group', { name: 'Tarjeta deslizable' })).toBe(card)
    expect(card.getAttribute('data-state')).toBe('closed')
  })

  it('abre acciones a la derecha al deslizar hacia la izquierda', () => {
    const onOpenChange = jest.fn()
    const onSwipeLeft = jest.fn()
    const { card, front } = setup({ onOpenChange, onSwipeLeft })
    drag(card)
    expect(card.getAttribute('data-state')).toBe('open-right')
    expect(front.style.transform).toContain('translate3d(-100px, 0px, 0)')
    expect(onOpenChange).toHaveBeenCalledWith('right')
    expect(onSwipeLeft).toHaveBeenCalledTimes(1)
  })

  it('no abre con un movimiento inferior al umbral', () => {
    const { card } = setup()
    drag(card, { x2: 260 })
    expect(card.getAttribute('data-state')).toBe('closed')
  })

  it('permite cerrar deslizando a la derecha desde una tarjeta abierta', () => {
    const { card } = setup({ defaultOpen: 'right' })
    expect(card.getAttribute('data-state')).toBe('open-right')
    drag(card, { x1: 100, x2: 210 })
    expect(card.getAttribute('data-state')).toBe('closed')
  })

  it('elimina solo después de un full swipe y de la animación de salida', () => {
    jest.useFakeTimers()
    const onDelete = jest.fn()
    const onFullSwipeLeft = jest.fn()
    const { card } = setup({ onDelete, onFullSwipeLeft, exitDuration: 240 })
    drag(card, { x1: 300, x2: 100 })
    expect(card.getAttribute('data-state')).toBe('leaving')
    expect(onDelete).not.toHaveBeenCalled()
    act(() => jest.advanceTimersByTime(240))
    expect(onDelete).toHaveBeenCalledTimes(1)
    expect(onFullSwipeLeft).toHaveBeenCalledTimes(1)
    expect(card.getAttribute('data-state')).toBe('closed')
  })

  it('sin onDelete un swipe largo revela las acciones, no ejecuta una eliminación', () => {
    const { card } = setup({ onDelete: undefined, onFullSwipeLeft: undefined })
    drag(card, { x1: 300, x2: 100 })
    expect(card.getAttribute('data-state')).toBe('open-right')
  })

  it('cierra solo al cumplirse autoCloseDelay', () => {
    jest.useFakeTimers()
    const { card } = setup({ autoClose: true, autoCloseDelay: 900 })
    drag(card)
    expect(card.getAttribute('data-state')).toBe('open-right')
    act(() => jest.advanceTimersByTime(899))
    expect(card.getAttribute('data-state')).toBe('open-right')
    act(() => jest.advanceTimersByTime(1))
    expect(card.getAttribute('data-state')).toBe('closed')
  })

  it('respeta sticky y el estilo heredado de rightActions', () => {
    const { card } = setup({ sticky: true, gradientAnimation: true, style: { borderRadius: 8 } })
    const panel = card.querySelector<HTMLElement>('[data-swipe-action-panel="right"]')!
    const p = { pointerId: 2, isPrimary: true, pointerType: 'mouse', button: 0, buttons: 1 }
    fireEvent.pointerDown(card, { ...p, clientX: 300, clientY: 100 })
    fireEvent.pointerMove(card, { ...p, clientX: 170, clientY: 100 })
    expect(panel.style.width).toBe('130px')
    expect(panel.style.background).toMatch(/^rgb\(/)
    expect(panel.style.borderRadius).toBe('8px')
    fireEvent.pointerUp(card, { ...p, clientX: 170, clientY: 100 })
  })

  it('mantiene la opción delay para renderizar las acciones', () => {
    jest.useFakeTimers()
    setup({ delay: 200 })
    expect(screen.queryByText('Delete action')).toBeNull()
    act(() => jest.advanceTimersByTime(200))
    expect(screen.getByText('Delete action')).toBeTruthy()
  })
})

describe('SwipeableCard • movimientos adicionales', () => {
  it('abre y cierra acciones de ambos lados', () => {
    const onSwipeRight = jest.fn()
    const { card } = setup({ leftActions, swipeDirections: 'both', leftSwipeWidth: 120, onSwipeRight })
    drag(card, { x1: 100, x2: 190 })
    expect(card.getAttribute('data-state')).toBe('open-left')
    expect(onSwipeRight).toHaveBeenCalledTimes(1)
    drag(card, { x1: 220, x2: 110 })
    expect(card.getAttribute('data-state')).toBe('closed')
  })

  it('full swipe a la derecha ejecuta solo su callback', () => {
    jest.useFakeTimers()
    const onFullSwipeRight = jest.fn()
    const onDelete = jest.fn()
    const { card } = setup({ leftActions, swipeDirections: 'both', onFullSwipeRight, onDelete })
    drag(card, { x1: 100, x2: 310 })
    expect(card.getAttribute('data-state')).toBe('leaving')
    act(() => jest.advanceTimersByTime(240))
    expect(onFullSwipeRight).toHaveBeenCalledTimes(1)
    expect(onDelete).not.toHaveBeenCalled()
  })

  it('swipe hacia arriba se ejecuta al soltar y después de animar', () => {
    jest.useFakeTimers()
    const onSwipeUp = jest.fn()
    const { card } = setup({ onSwipeUp })
    drag(card, { x1: 200, x2: 201, y1: 300, y2: 160 })
    // El gesto vertical nunca elimina: levanta la tarjeta, ejecuta la acción y vuelve.
    expect(card.getAttribute('data-state')).toBe('vertical-lifting')
    expect(onSwipeUp).not.toHaveBeenCalled()
    act(() => jest.advanceTimersByTime(90))
    expect(onSwipeUp).toHaveBeenCalledTimes(1)
    expect(card.getAttribute('data-state')).toBe('vertical-returning')
    act(() => jest.advanceTimersByTime(1000))
    expect(card.getAttribute('data-state')).toBe('closed')
  })

  it('swipe hacia abajo requiere habilitación explícita', () => {
    jest.useFakeTimers()
    const onSwipeDown = jest.fn()
    const { card } = setup({ verticalSwipe: 'both', onSwipeDown })
    drag(card, { x1: 200, x2: 201, y1: 100, y2: 230 })
    act(() => jest.advanceTimersByTime(240))
    expect(onSwipeDown).toHaveBeenCalledTimes(1)
  })

  it('mantiene el scroll táctil vertical nativo por defecto', () => {
    const onSwipeUp = jest.fn()
    const { card } = setup({ onSwipeUp })
    expect(card.style.touchAction).toBe('pan-y')
    drag(card, { x1: 180, x2: 181, y1: 250, y2: 120, pointerType: 'touch' })
    expect(onSwipeUp).not.toHaveBeenCalled()
    expect(card.getAttribute('data-state')).toBe('closed')
  })

  it('puede capturar el swipe vertical táctil mediante opt-in', () => {
    jest.useFakeTimers()
    const onSwipeUp = jest.fn()
    const { card } = setup({ onSwipeUp, enableVerticalTouch: true })
    expect(card.style.touchAction).toBe('none')
    drag(card, { x1: 180, x2: 180, y1: 240, y2: 80, pointerType: 'touch' })
    act(() => jest.advanceTimersByTime(240))
    expect(onSwipeUp).toHaveBeenCalledTimes(1)
  })

  it('cancela el gesto sin disparar acciones ni eliminar', () => {
    const onSwipeCancel = jest.fn()
    const onDelete = jest.fn()
    const { card } = setup({ onSwipeCancel, onDelete, defaultOpen: 'right' })
    drag(card, { x1: 200, x2: 310, cancel: true })
    expect(card.getAttribute('data-state')).toBe('open-right')
    expect(onSwipeCancel).toHaveBeenCalledTimes(1)
    expect(onDelete).not.toHaveBeenCalled()
  })

  it('reporta inicio, progreso y fin con información tipada', () => {
    const onSwipeStart = jest.fn()
    const onSwipeMove = jest.fn()
    const onSwipeEnd = jest.fn()
    const { card } = setup({ onSwipeStart, onSwipeMove, onSwipeEnd })
    drag(card)
    expect(onSwipeStart).toHaveBeenCalledTimes(1)
    expect(onSwipeMove).toHaveBeenCalledWith(expect.objectContaining({ axis: 'horizontal', direction: 'left', progress: 0.75 }))
    expect(onSwipeEnd).toHaveBeenCalledWith(expect.objectContaining({ direction: 'left' }))
  })
})

describe('SwipeableCard • accesibilidad y composición', () => {
  it('abre con flechas y cierra con Escape/Home', () => {
    const { card } = setup({ leftActions, swipeDirections: 'both' })
    fireEvent.keyDown(card, { key: 'ArrowLeft' })
    expect(card.getAttribute('data-state')).toBe('open-right')
    fireEvent.keyDown(card, { key: 'Escape' })
    expect(card.getAttribute('data-state')).toBe('closed')
    fireEvent.keyDown(card, { key: 'ArrowRight' })
    expect(card.getAttribute('data-state')).toBe('open-left')
    fireEvent.keyDown(card, { key: 'Home' })
    expect(card.getAttribute('data-state')).toBe('closed')
  })

  it('no inicia drag sobre un botón hijo', () => {
    const handler = jest.fn()
    setup({ children: <button onClick={handler}>Guardar</button> })
    const button = screen.getByRole('button', { name: 'Guardar' })
    drag(button, { x1: 200, x2: 60 })
    fireEvent.click(button)
    expect(handler).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId('card').getAttribute('data-state')).toBe('closed')
  })

  it('bloquea el click accidental inmediatamente después de arrastrar', () => {
    const handler = jest.fn()
    const { card } = setup({ children: <div onClick={handler}>Tarjeta clicable</div> })
    drag(card)
    fireEvent.click(screen.getByText('Tarjeta clicable'))
    expect(handler).not.toHaveBeenCalled()
  })

  it('disabled impide gestos y teclado', () => {
    const onDelete = jest.fn()
    const { card } = setup({ disabled: true, onDelete })
    drag(card, { x1: 300, x2: 30 })
    fireEvent.keyDown(card, { key: 'ArrowLeft' })
    expect(card.getAttribute('data-state')).toBe('closed')
    expect(card.hasAttribute('tabindex')).toBe(false)
    expect(onDelete).not.toHaveBeenCalled()
  })

  it('permite disparar Delete por teclado solo con permiso explícito', () => {
    jest.useFakeTimers()
    const onDelete = jest.fn()
    const { card } = setup({ onDelete, deleteOnKeyboard: true })
    fireEvent.keyDown(card, { key: 'Delete' })
    act(() => jest.advanceTimersByTime(240))
    expect(onDelete).toHaveBeenCalledTimes(1)
  })

  it('cierra al seleccionar un botón lateral si se habilita', () => {
    const { card } = setup({ defaultOpen: 'right', closeOnActionClick: true })
    fireEvent.click(screen.getByText('Delete action'))
    expect(card.getAttribute('data-state')).toBe('closed')
  })

  it('cierra al tocar fuera si se habilita', () => {
    const { card } = setup({ defaultOpen: 'right', closeOnOutsideClick: true })
    fireEvent.pointerDown(document.body, { pointerId: 9, pointerType: 'mouse' })
    expect(card.getAttribute('data-state')).toBe('closed')
  })

  it('expone una ref con open, close y reset', () => {
    const api = createRef<SwipeableCardHandle>()
    const { card } = setup({ ref: api })
    act(() => api.current?.open('right'))
    expect(card.getAttribute('data-state')).toBe('open-right')
    act(() => api.current?.close())
    expect(card.getAttribute('data-state')).toBe('closed')
    act(() => api.current?.open('right'))
    act(() => api.current?.reset())
    expect(card.getAttribute('data-state')).toBe('closed')
  })

  it('el padre puede controlar el panel abierto', () => {
    function Controlled (): React.JSX.Element {
      const [side, setSide] = useState<SwipeSide | null>(null)
      return (
        <>
          <button onClick={() => setSide('right')}>Abrir desde el padre</button>
          <SwipeableCard testId="card" open={side} rightActions={actions} onOpenChange={setSide}>
            {content}
          </SwipeableCard>
        </>
      )
    }
    render(<Controlled />)
    fireEvent.click(screen.getByText('Abrir desde el padre'))
    expect(screen.getByTestId('card').getAttribute('data-state')).toBe('open-right')
    fireEvent.keyDown(screen.getByTestId('card'), { key: 'Escape' })
    expect(screen.getByTestId('card').getAttribute('data-state')).toBe('closed')
  })

  it('permite deshabilitar el full swipe conservando la apertura', () => {
    const onDelete = jest.fn()
    const { card } = setup({ allowFullSwipe: false, onDelete })
    drag(card, { x1: 300, x2: 80 })
    expect(card.getAttribute('data-state')).toBe('open-right')
    expect(onDelete).not.toHaveBeenCalled()
  })

  it('aplica rotación y escala solo cuando se configuran', () => {
    const { card, front } = setup({ rotateOnSwipe: 3, scaleOnSwipe: 0.04 })
    const pointer = { pointerId: 7, isPrimary: true, pointerType: 'mouse', button: 0, buttons: 1 }
    fireEvent.pointerDown(card, { ...pointer, clientX: 300, clientY: 100 })
    fireEvent.pointerMove(card, { ...pointer, clientX: 200, clientY: 100 })
    expect(front.style.transform).toContain('rotate(-3deg)')
    expect(front.style.transform).toContain('scale(0.96)')
    fireEvent.pointerUp(card, { ...pointer, clientX: 200, clientY: 100 })
  })

  it('reset aborta un full-swipe pendiente e impide callbacks atrasados', () => {
    jest.useFakeTimers()
    const onDelete = jest.fn()
    const ref = createRef<SwipeableCardHandle>()
    const { card } = setup({ ref, onDelete })
    drag(card, { x1: 300, x2: 100 })
    expect(card.getAttribute('data-state')).toBe('leaving')
    act(() => ref.current?.reset())
    act(() => jest.advanceTimersByTime(1000))
    expect(onDelete).not.toHaveBeenCalled()
    expect(card.getAttribute('data-state')).toBe('closed')
  })
  it('limpia timers cuando se desmonta durante un full swipe', () => {
    jest.useFakeTimers()
    const onDelete = jest.fn()
    const { card, unmount } = setup({ onDelete })
    drag(card, { x1: 300, x2: 90 })
    unmount()
    act(() => jest.advanceTimersByTime(500))
    expect(onDelete).not.toHaveBeenCalled()
  })
})

describe('SwipeableCard • regresiones de gesto', () => {
  const nested = <div><p><span>Contenido anidado</span></p></div>
  const held = { pointerId: 1, isPrimary: true, pointerType: 'mouse', button: 0, buttons: 1 }
  // Medidas del carrito del POS.
  const cart = {
    swipeWidth: 52,
    leftActions,
    swipeDirections: 'both',
    minFullSwipeDistance: 130,
    resistance: 0.2
  } as const

  it('ignora la pérdida de la captura implícita del hijo al tomarla la tarjeta', () => {
    const onSwipeCancel = jest.fn()
    const { card } = setup({ children: nested, onSwipeCancel })
    const child = screen.getByText('Contenido anidado')
    const touch = { ...held, pointerType: 'touch' }
    fireEvent.pointerDown(child, { ...touch, clientX: 300, clientY: 100 })
    fireEvent.pointerMove(child, { ...touch, clientX: 280, clientY: 100 })
    fireEvent.lostPointerCapture(child, touch)
    expect(card.getAttribute('data-state')).toBe('dragging')
    fireEvent.pointerMove(card, { ...touch, clientX: 230, clientY: 100 })
    fireEvent.pointerUp(card, { ...touch, buttons: 0, clientX: 230, clientY: 100 })
    expect(card.getAttribute('data-state')).toBe('open-right')
    expect(onSwipeCancel).not.toHaveBeenCalled()
  })

  it('cancela cuando la propia tarjeta pierde la captura del gesto, no la de otro puntero', () => {
    const onSwipeCancel = jest.fn()
    const { card } = setup({ onSwipeCancel })
    fireEvent.pointerDown(card, { ...held, clientX: 300, clientY: 100 })
    fireEvent.pointerMove(card, { ...held, clientX: 230, clientY: 100 })
    fireEvent.lostPointerCapture(card, { ...held, pointerId: 5 })
    expect(card.getAttribute('data-state')).toBe('dragging')
    fireEvent.lostPointerCapture(card, held)
    expect(card.getAttribute('data-state')).toBe('closed')
    expect(onSwipeCancel).toHaveBeenCalledTimes(1)
  })

  it('soltar fuera antes de fijar el eje termina el gesto', () => {
    const { card } = setup({ children: nested })
    const child = screen.getByText('Contenido anidado')
    fireEvent.pointerDown(child, { ...held, clientX: 300, clientY: 100 })
    fireEvent.pointerUp(document.body, { ...held, buttons: 0, clientX: 300, clientY: 160 })
    fireEvent.pointerMove(child, { ...held, clientX: 100, clientY: 100 })
    expect(card.getAttribute('data-state')).toBe('closed')
  })

  it('sin botón pulsado la tarjeta no sigue al ratón ni elimina con el siguiente clic', () => {
    jest.useFakeTimers()
    const onDelete = jest.fn()
    const { card, front } = setup({ onDelete })
    fireEvent.pointerDown(card, { ...held, clientX: 300, clientY: 100 })
    fireEvent.pointerMove(card, { ...held, buttons: 0, clientX: 100, clientY: 100 })
    expect(front.style.transform).toContain('translate3d(0px, 0px, 0)')
    fireEvent.pointerDown(card, { ...held, clientX: 100, clientY: 100 })
    fireEvent.pointerUp(card, { ...held, buttons: 0, clientX: 100, clientY: 100 })
    act(() => jest.advanceTimersByTime(1000))
    expect(onDelete).not.toHaveBeenCalled()
  })

  it('perder el botón a mitad del arrastre lo cancela', () => {
    const onSwipeCancel = jest.fn()
    const { card } = setup({ onSwipeCancel })
    fireEvent.pointerDown(card, { ...held, clientX: 300, clientY: 100 })
    fireEvent.pointerMove(card, { ...held, clientX: 100, clientY: 100 })
    fireEvent.pointerMove(card, { ...held, buttons: 0, clientX: 90, clientY: 100 })
    expect(card.getAttribute('data-state')).toBe('closed')
    expect(onSwipeCancel).toHaveBeenCalledTimes(1)
  })

  it('una pulsación primaria nueva descarta el gesto que quedó sin soltar', () => {
    const onSwipeCancel = jest.fn()
    const { card } = setup({ onSwipeCancel })
    fireEvent.pointerDown(card, { ...held, pointerType: 'touch', clientX: 300, clientY: 100 })
    fireEvent.pointerMove(card, { ...held, pointerType: 'touch', clientX: 250, clientY: 100 })
    const next = { ...held, pointerId: 2 }
    fireEvent.pointerDown(card, { ...next, clientX: 300, clientY: 100 })
    expect(onSwipeCancel).toHaveBeenCalledTimes(1)
    fireEvent.pointerMove(card, { ...next, clientX: 230, clientY: 100 })
    fireEvent.pointerUp(card, { ...next, buttons: 0, clientX: 230, clientY: 100 })
    expect(card.getAttribute('data-state')).toBe('open-right')
  })

  it('retira los oyentes de window al soltar y al desmontar', () => {
    interface Entry { type: string, listener: unknown, capture: boolean }
    let active: Entry[] = []
    const entry = (type: string, listener: unknown, options?: boolean | EventListenerOptions): Entry =>
      ({ type, listener, capture: typeof options === 'object' ? Boolean(options.capture) : Boolean(options) })
    const same = (a: Entry, b: Entry): boolean => a.type === b.type && a.listener === b.listener && a.capture === b.capture
    const isRelease = (type: string): boolean => type === 'pointerup' || type === 'pointercancel'
    const add = window.addEventListener.bind(window)
    const remove = window.removeEventListener.bind(window)
    jest.spyOn(window, 'addEventListener').mockImplementation((type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions) => {
      if (isRelease(type)) active.push(entry(type, listener, options))
      add(type, listener, options)
    })
    jest.spyOn(window, 'removeEventListener').mockImplementation((type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions) => {
      active = active.filter((item) => !same(item, entry(type, listener, options)))
      remove(type, listener, options)
    })
    const { card, unmount } = setup()
    expect(active).toEqual([])
    fireEvent.pointerDown(card, { ...held, clientX: 300, clientY: 100 })
    expect(active.map(({ type, capture }) => [type, capture])).toEqual([['pointerup', true], ['pointercancel', true]])
    fireEvent.pointerUp(card, { ...held, buttons: 0, clientX: 300, clientY: 100 })
    expect(active).toEqual([])
    fireEvent.pointerDown(card, { ...held, clientX: 300, clientY: 100 })
    unmount()
    expect(active).toEqual([])
  })

  it.each([
    ['right', 300, -1],
    ['left', 100, 1]
  ] as const)('con el panel %s abierto exige el recorrido físico completo para eliminar', (side, x1, sign) => {
    jest.useFakeTimers()
    const onDelete = jest.fn()
    const { card } = setup({ ...cart, onDelete, defaultOpen: side })
    fireEvent.pointerDown(card, { ...held, clientX: x1, clientY: 100 })
    fireEvent.pointerMove(card, { ...held, clientX: x1 + sign * 80, clientY: 100 })
    expect(card.getAttribute('data-delete-zone')).toBe('idle')
    fireEvent.pointerMove(card, { ...held, clientX: x1 + sign * 129, clientY: 100 })
    expect(card.getAttribute('data-delete-zone')).toBe('approaching')
    fireEvent.pointerUp(card, { ...held, buttons: 0, clientX: x1 + sign * 129, clientY: 100 })
    act(() => jest.advanceTimersByTime(1000))
    expect(onDelete).not.toHaveBeenCalled()
    expect(card.getAttribute('data-state')).toBe(`open-${side}`)
    // La resistencia no aleja el umbral: 130 px físicos bastan.
    drag(card, { x1, x2: x1 + sign * 130 })
    act(() => jest.advanceTimersByTime(1000))
    expect(onDelete).toHaveBeenCalledTimes(1)
  })

  it('desde cerrada elimina justo al alcanzar el mínimo', () => {
    jest.useFakeTimers()
    const onDelete = jest.fn()
    const { card } = setup({ ...cart, onDelete })
    drag(card, { x1: 300, x2: 171 })
    act(() => jest.advanceTimersByTime(1000))
    expect(onDelete).not.toHaveBeenCalled()
    fireEvent.keyDown(card, { key: 'Escape' })
    drag(card, { x1: 300, x2: 170 })
    act(() => jest.advanceTimersByTime(1000))
    expect(onDelete).toHaveBeenCalledTimes(1)
  })

  const swipeable = (props: Partial<SwipeableCardProps>): React.JSX.Element => (
    <SwipeableCard testId="card" rightActions={actions} {...props}>{content}</SwipeableCard>
  )

  it('deshabilitar durante la salida impide la eliminación', () => {
    jest.useFakeTimers()
    const onDelete = jest.fn()
    const { rerender } = render(swipeable({ onDelete }))
    const card = screen.getByTestId('card')
    drag(card, { x1: 300, x2: 100 })
    expect(card.getAttribute('data-state')).toBe('leaving')
    rerender(swipeable({ onDelete, disabled: true }))
    expect(card.getAttribute('data-state')).toBe('closed')
    act(() => jest.advanceTimersByTime(1000))
    expect(onDelete).not.toHaveBeenCalled()
  })

  it('deshabilitar a mitad del gesto lo cancela y vuelve al panel vigente', () => {
    jest.useFakeTimers()
    const onDelete = jest.fn()
    const onSwipeCancel = jest.fn()
    const props = { onDelete, onSwipeCancel, defaultOpen: 'right' } as const
    const { rerender } = render(swipeable(props))
    const card = screen.getByTestId('card')
    const front = card.querySelector<HTMLElement>('[class*="frontContent"]')!
    fireEvent.pointerDown(card, { ...held, clientX: 300, clientY: 100 })
    fireEvent.pointerMove(card, { ...held, clientX: 100, clientY: 100 })
    expect(card.getAttribute('data-ready')).toBe('true')
    rerender(swipeable({ ...props, disabled: true }))
    expect(card.getAttribute('data-state')).toBe('open-right')
    expect(card.getAttribute('data-delete-zone')).toBe('idle')
    expect(front.style.transform).toContain('translate3d(-100px, 0px, 0)')
    fireEvent.pointerUp(card, { ...held, buttons: 0, clientX: 100, clientY: 100 })
    act(() => jest.advanceTimersByTime(1000))
    expect(onDelete).not.toHaveBeenCalled()
    expect(onSwipeCancel).toHaveBeenCalledTimes(1)
  })

  it('durante el gesto evita el arrastre nativo de imágenes, salvo draggable explícito', () => {
    const { card } = setup({
      children: <div><img alt="foto" /><div draggable="true"><i>asa</i></div></div>
    })
    const image = screen.getByAltText('foto')
    // fireEvent devuelve false cuando se llamó a preventDefault.
    expect(fireEvent.dragStart(image)).toBe(true)
    fireEvent.pointerDown(image, { ...held, clientX: 300, clientY: 100 })
    expect(fireEvent.dragStart(image)).toBe(false)
    expect(fireEvent.dragStart(screen.getByText('asa'))).toBe(true)
    expect(card.getAttribute('data-state')).toBe('closed')
  })

  it('un contenedor arrastrable externo no reactiva el arrastre nativo de la imagen', () => {
    render(<div draggable="true"><SwipeableCard><img alt="externa" /></SwipeableCard></div>)
    const image = screen.getByAltText('externa')
    fireEvent.pointerDown(image, { ...held, clientX: 300, clientY: 100 })
    expect(fireEvent.dragStart(image)).toBe(false)
  })
})

describe('SwipeableCard • regresiones de paneles', () => {
  it('controlada, conserva su posición si el padre no acepta el cambio', () => {
    const onOpenChange = jest.fn()
    const { card, front } = setup({ open: null, onOpenChange })
    drag(card)
    expect(onOpenChange).toHaveBeenCalledWith('right')
    expect(card.getAttribute('data-state')).toBe('closed')
    expect(front.style.transform).toContain('translate3d(0px, 0px, 0)')
  })

  it('controlada, reset solicita el cierre sin moverla por su cuenta', () => {
    const onOpenChange = jest.fn()
    const api = createRef<SwipeableCardHandle>()
    const { card, front } = setup({ ref: api, open: 'right', onOpenChange })
    act(() => api.current?.reset())
    act(() => api.current?.close())
    expect(onOpenChange.mock.calls).toEqual([[null], [null]])
    expect(card.getAttribute('data-state')).toBe('open-right')
    expect(front.style.transform).toContain('translate3d(-100px, 0px, 0)')
  })

  it('un panel que aparece después del primer render nace inerte', () => {
    const { rerender } = render(<SwipeableCard testId="card">{content}</SwipeableCard>)
    rerender(<SwipeableCard testId="card" rightActions={actions} leftActions={leftActions}>{content}</SwipeableCard>)
    const panels = Array.from(screen.getByTestId('card').querySelectorAll<HTMLElement>('[data-swipe-action-panel]'))
    expect(panels.map((panel) => panel.inert)).toEqual([true, true])
  })

  it('al cerrar con el foco en una acción lo devuelve a la tarjeta', () => {
    const { card } = setup({ defaultOpen: 'right' })
    const button = screen.getByText('Delete action')
    button.focus()
    fireEvent.keyDown(button, { key: 'Escape' })
    expect(document.activeElement).toBe(card)
  })

  it('al cerrar no roba el foco que está fuera del panel', () => {
    const { card } = setup({ defaultOpen: 'right', closeOnOutsideClick: true })
    const outside = document.body.appendChild(document.createElement('button'))
    outside.focus()
    fireEvent.pointerDown(document.body, { pointerId: 9, pointerType: 'mouse' })
    expect(card.getAttribute('data-state')).toBe('closed')
    expect(document.activeElement).toBe(outside)
    outside.remove()
  })

  it.each([
    ['left', 'ArrowRight', { rightActions: actions }],
    ['right', 'ArrowLeft', { rightActions: undefined, leftActions }]
  ] as const)('no abre el lado %s si no tiene panel', (side, key, panels) => {
    const onOpenChange = jest.fn()
    const api = createRef<SwipeableCardHandle>()
    const { card, front } = setup({ ref: api, swipeDirections: 'both', onOpenChange, ...panels })
    fireEvent.keyDown(card, { key })
    act(() => api.current?.open(side))
    expect(card.getAttribute('data-state')).toBe('closed')
    expect(front.style.transform).toContain('translate3d(0px, 0px, 0)')
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('closeOnActionClick cierra aunque la acción detenga la propagación, después de ejecutarla', () => {
    jest.useFakeTimers()
    const order: string[] = []
    const { card } = setup({
      defaultOpen: 'right',
      closeOnActionClick: true,
      onOpenChange: () => { order.push('close') },
      rightActions: <button onClick={(event) => { event.stopPropagation(); order.push('action') }}><b>Borrar</b></button>
    })
    fireEvent.click(screen.getByText('Borrar'))
    act(() => jest.advanceTimersByTime(0))
    expect(order).toEqual(['action', 'close'])
    expect(card.getAttribute('data-state')).toBe('closed')
  })

  it('closeOnActionClick avisa una sola vez y no actúa con un clic suprimido ni fuera del panel', () => {
    jest.useFakeTimers()
    const onOpenChange = jest.fn()
    const { card } = setup({ open: 'right', closeOnActionClick: true, onOpenChange })
    drag(card, { x1: 300, x2: 285 })
    onOpenChange.mockClear()
    fireEvent.click(screen.getByText('Delete action'))
    act(() => jest.advanceTimersByTime(1000))
    fireEvent.click(screen.getByText('Swipe me!'))
    act(() => jest.advanceTimersByTime(0))
    expect(onOpenChange).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText('Delete action'))
    act(() => jest.advanceTimersByTime(0))
    expect(onOpenChange.mock.calls).toEqual([[null]])
  })
})

describe('SwipeableCard • regresiones de la segunda revisión', () => {
  const held = { pointerId: 1, isPrimary: true, pointerType: 'mouse', button: 0, buttons: 1 }

  it.each([true, false])('una acción que deshabilita la tarjeta también la cierra (stopPropagation: %s)', (stop) => {
    jest.useFakeTimers()
    const onOpenChange = jest.fn()
    const onDelete = jest.fn()
    function Host (): React.JSX.Element {
      const [disabled, setDisabled] = useState(false)
      return (
        <>
          <button onClick={() => setDisabled(false)}>Rehabilitar</button>
          <SwipeableCard
            testId="card"
            defaultOpen="right"
            closeOnActionClick
            disabled={disabled}
            onOpenChange={onOpenChange}
            onDelete={onDelete}
            rightActions={<button onClick={(event) => { if (stop) event.stopPropagation(); setDisabled(true) }}>Procesar</button>}
          >
            {content}
          </SwipeableCard>
        </>
      )
    }
    render(<Host />)
    const card = screen.getByTestId('card')
    fireEvent.click(screen.getByText('Procesar'))
    act(() => jest.advanceTimersByTime(0))
    expect(card.getAttribute('data-state')).toBe('closed')
    drag(card, { x1: 300, x2: 60 })
    fireEvent.click(screen.getByText('Rehabilitar'))
    act(() => jest.advanceTimersByTime(1000))
    expect(card.getAttribute('data-state')).toBe('closed')
    expect(onOpenChange.mock.calls).toEqual([[null]])
    expect(onDelete).not.toHaveBeenCalled()
  })

  it.each(['unmount', 'reset'] as const)('%s descarta el cierre diferido de la acción', (how) => {
    jest.useFakeTimers()
    const onOpenChange = jest.fn()
    const api = createRef<SwipeableCardHandle>()
    const { unmount } = setup({
      ref: api,
      open: 'right',
      closeOnActionClick: true,
      onOpenChange,
      rightActions: <button onClick={(event) => event.stopPropagation()}>Procesar</button>
    })
    fireEvent.click(screen.getByText('Procesar'))
    if (how === 'unmount') unmount()
    else act(() => api.current?.reset())
    act(() => jest.advanceTimersByTime(1000))
    expect(onOpenChange).toHaveBeenCalledTimes(how === 'unmount' ? 0 : 1)
  })

  it('si el panel abierto desaparece se cierra, avisa una vez, conserva el foco y no reaparece abierto', () => {
    const onOpenChange = jest.fn()
    const view = (rightActions?: React.ReactNode): React.JSX.Element => (
      <SwipeableCard testId="card" defaultOpen="right" onOpenChange={onOpenChange} rightActions={rightActions}>{content}</SwipeableCard>
    )
    const { rerender } = render(view(actions))
    const card = screen.getByTestId('card')
    const front = card.querySelector<HTMLElement>('[class*="frontContent"]')!
    act(() => screen.getByText('Delete action').focus())
    rerender(view())
    expect(card.getAttribute('data-state')).toBe('closed')
    expect(front.style.transform).toContain('translate3d(0px, 0px, 0)')
    expect(screen.getByRole('status').textContent).toBe('')
    expect(document.activeElement).toBe(card)
    rerender(view(actions))
    expect(card.getAttribute('data-state')).toBe('closed')
    expect(onOpenChange.mock.calls).toEqual([[null]])
  })

  it('si el panel desaparece sin tener el foco, no lo roba', () => {
    const { rerender } = render(<SwipeableCard testId="card" defaultOpen="right" rightActions={actions}>{content}</SwipeableCard>)
    const button = screen.getByText('Delete action')
    act(() => { button.focus(); button.blur() })
    rerender(<SwipeableCard testId="card">{content}</SwipeableCard>)
    expect(document.activeElement).toBe(document.body)
  })

  it.each(['left', 'right'] as const)('controlada con open=%s sin ese panel se presenta cerrada sin avisar al padre', (side) => {
    jest.useFakeTimers()
    const onOpenChange = jest.fn()
    const { card, front } = setup({
      open: side,
      onOpenChange,
      autoClose: true,
      rightActions: side === 'right' ? undefined : actions,
      leftActions: side === 'left' ? undefined : leftActions
    })
    expect(card.getAttribute('data-state')).toBe('closed')
    expect(front.style.transform).toContain('translate3d(0px, 0px, 0)')
    act(() => jest.advanceTimersByTime(10000))
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('el swipe completo hacia un lado sin panel sigue eliminando', () => {
    jest.useFakeTimers()
    const onDelete = jest.fn()
    const { card } = setup({ swipeDirections: 'both', onDelete })
    drag(card, { x1: 60, x2: 300 })
    act(() => jest.advanceTimersByTime(1000))
    expect(onDelete.mock.calls).toEqual([['right']])
  })

  it('una pulsación nueva no hereda la supresión de clic de un gesto huérfano', () => {
    const handler = jest.fn()
    const { card } = setup({ children: <div onClick={handler}>Tarjeta clicable</div> })
    const target = screen.getByText('Tarjeta clicable')
    fireEvent.pointerDown(card, { ...held, clientX: 300, clientY: 100 })
    fireEvent.pointerMove(card, { ...held, clientX: 250, clientY: 100 })
    fireEvent.pointerDown(target, { ...held, clientX: 200, clientY: 100 })
    fireEvent.pointerUp(target, { ...held, buttons: 0, clientX: 200, clientY: 100 })
    fireEvent.click(target)
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('si cambia onDelete a mitad del gesto ejecuta el nuevo', () => {
    jest.useFakeTimers()
    const before = jest.fn()
    const after = jest.fn()
    const view = (onDelete: () => void): React.JSX.Element => <SwipeableCard testId="card" onDelete={onDelete}>{content}</SwipeableCard>
    const { rerender } = render(view(before))
    const card = screen.getByTestId('card')
    fireEvent.pointerDown(card, { ...held, clientX: 300, clientY: 100 })
    fireEvent.pointerMove(card, { ...held, clientX: 100, clientY: 100 })
    rerender(view(after))
    fireEvent.pointerUp(card, { ...held, buttons: 0, clientX: 100, clientY: 100 })
    act(() => jest.advanceTimersByTime(1000))
    expect(after).toHaveBeenCalledTimes(1)
    expect(before).not.toHaveBeenCalled()
  })
})
