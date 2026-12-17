import type React from 'react'
import { act, renderHook } from '@testing-library/react'
import { DRAG_TOGGLE_THRESHOLD, PANEL_SETTLE_MS, resolvePanelDrag, usePanelDrag, usePanelSettle, useSwipeToClose } from './useAsideDrag'

describe('resolvePanelDrag', () => {
  it('un gesto mínimo es un clic', () => {
    expect(resolvePanelDrag(true, 2)).toBe('click')
    expect(resolvePanelDrag(false, -3)).toBe('click')
  })

  it('arrastrar y volver al origen no es un clic', () => {
    expect(resolvePanelDrag(true, 1, 30)).toBe('none')
    expect(resolvePanelDrag(true, 1, 4)).toBe('click')
  })

  it('contrae solo al arrastrar a la izquierda más allá del umbral', () => {
    expect(resolvePanelDrag(true, -DRAG_TOGGLE_THRESHOLD)).toBe('toggle')
    expect(resolvePanelDrag(true, -20)).toBe('none')
    expect(resolvePanelDrag(true, 200)).toBe('none')
  })

  it('expande solo al arrastrar a la derecha más allá del umbral', () => {
    expect(resolvePanelDrag(false, DRAG_TOGGLE_THRESHOLD + 1)).toBe('toggle')
    expect(resolvePanelDrag(false, -200)).toBe('none')
  })
})

interface FakePointer { clientX: number, clientY?: number, timeStamp?: number, buttons?: number, pointerId?: number }

const target = () => ({
  setPointerCapture: jest.fn(),
  hasPointerCapture: () => true,
  releasePointerCapture: jest.fn(),
  getBoundingClientRect: () => ({ width: 300 })
})

// jsdom puede no tener PointerEvent: objetos sintéticos con lo que leen los handlers.
const ev = (init: FakePointer, currentTarget = target(), eventTarget: unknown = currentTarget): React.PointerEvent<HTMLElement> => ({
  pointerId: init.pointerId ?? 1,
  pointerType: 'mouse',
  button: 0,
  buttons: init.buttons ?? 1,
  clientX: init.clientX,
  clientY: init.clientY ?? 0,
  timeStamp: init.timeStamp ?? 0,
  currentTarget,
  target: eventTarget,
  preventDefault: jest.fn(),
  stopPropagation: jest.fn()
}) as unknown as React.PointerEvent<HTMLElement>

describe('usePanelDrag', () => {
  const setup = (expanded = true) => {
    const onToggle = jest.fn()
    const hook = renderHook(() => usePanelDrag({ expanded, onToggle }))
    const h = () => hook.result.current.handlers
    return { onToggle, hook, h }
  }

  it('un clic sin arrastre alterna', () => {
    const { onToggle, h } = setup()
    act(() => { h().onPointerDown(ev({ clientX: 100 })) })
    act(() => { h().onPointerUp(ev({ clientX: 101, buttons: 0 })) })
    expect(onToggle).toHaveBeenCalledTimes(1)
  })

  it('un arrastre corto no alterna; uno largo en la dirección válida sí', () => {
    const { onToggle, h } = setup()
    act(() => { h().onPointerDown(ev({ clientX: 100 })) })
    act(() => { h().onPointerMove(ev({ clientX: 70 })) })
    act(() => { h().onPointerUp(ev({ clientX: 70, buttons: 0 })) })
    expect(onToggle).not.toHaveBeenCalled()

    act(() => { h().onPointerDown(ev({ clientX: 100 })) })
    act(() => { h().onPointerMove(ev({ clientX: 100 - DRAG_TOGGLE_THRESHOLD })) })
    act(() => { h().onPointerUp(ev({ clientX: 100 - DRAG_TOGGLE_THRESHOLD, buttons: 0 })) })
    expect(onToggle).toHaveBeenCalledTimes(1)
  })

  it('arrastrar y volver al origen no alterna', () => {
    const { onToggle, h } = setup()
    act(() => { h().onPointerDown(ev({ clientX: 100 })) })
    act(() => { h().onPointerMove(ev({ clientX: 60 })) })
    act(() => { h().onPointerMove(ev({ clientX: 100 })) })
    act(() => { h().onPointerUp(ev({ clientX: 100, buttons: 0 })) })
    expect(onToggle).not.toHaveBeenCalled()
  })

  it('si se pierde la captura cancela sin alternar', () => {
    const { onToggle, hook, h } = setup()
    act(() => { h().onPointerDown(ev({ clientX: 100 })) })
    act(() => { h().onPointerMove(ev({ clientX: 60 })) })
    expect(hook.result.current.dragging).toBe(true)
    act(() => { h().onLostPointerCapture(ev({ clientX: 60, buttons: 0 })) })
    expect(hook.result.current.dragging).toBe(false)
    expect(hook.result.current.offset).toBe(0)
    // Un pointerup posterior ya no cuenta.
    act(() => { h().onPointerUp(ev({ clientX: 100, buttons: 0 })) })
    expect(onToggle).not.toHaveBeenCalled()
  })

  it('ignora la pérdida de captura de un hijo (burbujeo)', () => {
    const { onToggle, hook, h } = setup()
    const handle = target()
    act(() => { h().onPointerDown(ev({ clientX: 100 }, handle)) })
    act(() => { h().onPointerMove(ev({ clientX: 30 }, handle)) })
    act(() => { h().onLostPointerCapture(ev({ clientX: 30 }, handle, {})) })
    expect(hook.result.current.dragging).toBe(true)
    act(() => { h().onPointerUp(ev({ clientX: 30, buttons: 0 }, handle)) })
    expect(onToggle).toHaveBeenCalledTimes(1)
  })

  it('un movimiento sin botón pulsado cancela la vista previa', () => {
    const { onToggle, hook, h } = setup()
    act(() => { h().onPointerDown(ev({ clientX: 100 })) })
    act(() => { h().onPointerMove(ev({ clientX: 60 })) })
    act(() => { h().onPointerMove(ev({ clientX: 30, buttons: 0 })) })
    expect(hook.result.current.offset).toBe(0)
    expect(hook.result.current.dragging).toBe(false)
    act(() => { h().onPointerUp(ev({ clientX: 30, buttons: 0 })) })
    expect(onToggle).not.toHaveBeenCalled()
  })
})

describe('usePanelDrag: ancho en vivo', () => {
  const bounds = (start: number) => () => ({ start, min: 56, max: 266 })

  it('publica el ancho acotado mientras arrastra y lo libera tras aplicar el toggle', () => {
    const onWidthPreview = jest.fn()
    const onToggle = jest.fn()
    const hook = renderHook(({ expanded }) => usePanelDrag({ expanded, onToggle, measure: bounds(266), onWidthPreview }), { initialProps: { expanded: true } })
    const h = () => hook.result.current.handlers
    act(() => { h().onPointerDown(ev({ clientX: 266 })) })
    act(() => { h().onPointerMove(ev({ clientX: 200 })) })
    expect(onWidthPreview).toHaveBeenLastCalledWith(200)
    expect(hook.result.current.width).toBe(200)
    act(() => { h().onPointerMove(ev({ clientX: 0 })) })
    expect(onWidthPreview).toHaveBeenLastCalledWith(56)
    act(() => { h().onPointerUp(ev({ clientX: 0, buttons: 0 })) })
    expect(onToggle).toHaveBeenCalledTimes(1)
    expect(hook.result.current.width).toBeNull()
    // Hasta que el estado final llega como prop, el layout conserva el ancho en vivo.
    expect(onWidthPreview).not.toHaveBeenLastCalledWith(null)
    hook.rerender({ expanded: false })
    expect(onWidthPreview).toHaveBeenLastCalledWith(null)
  })

  it('desde contraído crece hacia el ancho expandido sin pasarlo', () => {
    const onWidthPreview = jest.fn()
    const hook = renderHook(() => usePanelDrag({ expanded: false, onToggle: jest.fn(), measure: bounds(56), onWidthPreview }))
    const h = () => hook.result.current.handlers
    act(() => { h().onPointerDown(ev({ clientX: 56 })) })
    act(() => { h().onPointerMove(ev({ clientX: 500 })) })
    expect(onWidthPreview).toHaveBeenLastCalledWith(266)
  })

  it('si no alterna, libera la vista previa al soltar', () => {
    const onWidthPreview = jest.fn()
    const onToggle = jest.fn()
    const hook = renderHook(() => usePanelDrag({ expanded: true, onToggle, measure: bounds(266), onWidthPreview }))
    const h = () => hook.result.current.handlers
    act(() => { h().onPointerDown(ev({ clientX: 266 })) })
    act(() => { h().onPointerMove(ev({ clientX: 246 })) })
    act(() => { h().onPointerUp(ev({ clientX: 246, buttons: 0 })) })
    expect(onToggle).not.toHaveBeenCalled()
    expect(onWidthPreview).toHaveBeenLastCalledWith(null)
  })

  it('si el consumidor no aplica el toggle, la vista previa se libera por tiempo', () => {
    jest.useFakeTimers()
    try {
      const onWidthPreview = jest.fn()
      const hook = renderHook(() => usePanelDrag({ expanded: true, onToggle: jest.fn(), measure: bounds(266), onWidthPreview }))
      const h = () => hook.result.current.handlers
      act(() => { h().onPointerDown(ev({ clientX: 266 })) })
      act(() => { h().onPointerMove(ev({ clientX: 100 })) })
      act(() => { h().onPointerUp(ev({ clientX: 100, buttons: 0 })) })
      expect(onWidthPreview).not.toHaveBeenLastCalledWith(null)
      act(() => { jest.advanceTimersByTime(500) })
      expect(onWidthPreview).toHaveBeenLastCalledWith(null)
    } finally {
      jest.useRealTimers()
    }
  })
})

describe('usePanelSettle', () => {
  beforeEach(() => { jest.useFakeTimers() })
  afterEach(() => {
    jest.useRealTimers()
    delete (window as { matchMedia?: unknown }).matchMedia
  })

  const setup = (collapsed = false, live = false) =>
    renderHook(({ c, l }) => usePanelSettle(c, l), { initialProps: { c: collapsed, l: live } })

  it('no se asienta al montar ni al empezar a arrastrar', () => {
    const hook = setup()
    expect(hook.result.current).toBe(false)
    hook.rerender({ c: false, l: true })
    expect(hook.result.current).toBe(false)
  })

  it('al alternar se asienta en el mismo render y termina tras la duración', () => {
    const hook = setup()
    hook.rerender({ c: true, l: false })
    expect(hook.result.current).toBe(true)
    act(() => { jest.advanceTimersByTime(PANEL_SETTLE_MS - 1) })
    expect(hook.result.current).toBe(true)
    act(() => { jest.advanceTimersByTime(1) })
    expect(hook.result.current).toBe(false)
  })

  it('al soltar el asa se asienta aunque no alterne', () => {
    const hook = setup(false, true)
    hook.rerender({ c: false, l: false })
    expect(hook.result.current).toBe(true)
    act(() => { jest.advanceTimersByTime(PANEL_SETTLE_MS) })
    expect(hook.result.current).toBe(false)
  })

  it('alternar de nuevo a mitad reinicia el asentamiento', () => {
    const hook = setup()
    hook.rerender({ c: true, l: false })
    act(() => { jest.advanceTimersByTime(200) })
    hook.rerender({ c: false, l: false })
    act(() => { jest.advanceTimersByTime(200) })
    expect(hook.result.current).toBe(true)
    act(() => { jest.advanceTimersByTime(PANEL_SETTLE_MS - 200) })
    expect(hook.result.current).toBe(false)
  })

  it('con movimiento reducido no hay asentamiento', () => {
    window.matchMedia = jest.fn().mockReturnValue({ matches: true })
    const hook = setup()
    hook.rerender({ c: true, l: false })
    expect(hook.result.current).toBe(false)
  })
})

describe('useSwipeToClose', () => {
  const setup = () => {
    const onClose = jest.fn()
    const hook = renderHook(() => useSwipeToClose({ enabled: true, onClose }))
    const h = () => hook.result.current.handlers
    const swipe = (points: Array<[number, number, number]>): void => {
      const [x0, y0, t0] = points[0]
      act(() => { h().onPointerDown(ev({ clientX: x0, clientY: y0, timeStamp: t0 })) })
      points.slice(1).forEach(([x, y, t]) => { act(() => { h().onPointerMove(ev({ clientX: x, clientY: y, timeStamp: t })) }) })
      const [x, y, t] = points[points.length - 1]
      act(() => { h().onPointerUp(ev({ clientX: x, clientY: y, timeStamp: t, buttons: 0 })) })
    }
    const click = (detail = 1): jest.Mock => {
      const preventDefault = jest.fn()
      act(() => { h().onClickCapture({ detail, preventDefault, stopPropagation: jest.fn() } as unknown as React.MouseEvent<HTMLElement>) })
      return preventDefault
    }
    return { onClose, hook, h, swipe, click }
  }

  it('lento: -20% del ancho no cierra; -35% sí', () => {
    const { onClose, swipe } = setup()
    swipe([[300, 0, 0], [240, 0, 1000]])
    expect(onClose).not.toHaveBeenCalled()
    swipe([[300, 0, 0], [195, 0, 1000]])
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('rápido cierra si recorrió la distancia mínima; un toque rápido corto no', () => {
    const { onClose, swipe } = setup()
    swipe([[300, 0, 0], [270, 0, 20]])
    expect(onClose).not.toHaveBeenCalled()
    swipe([[300, 0, 0], [250, 0, 50]])
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('un gesto vertical no cierra ni anula el clic', () => {
    const { onClose, swipe, click } = setup()
    swipe([[300, 0, 0], [298, 200, 50]])
    expect(onClose).not.toHaveBeenCalled()
    expect(click()).not.toHaveBeenCalled()
  })

  it('tras un arrastre horizontal anula el clic que lo termina', () => {
    const { swipe, click } = setup()
    swipe([[300, 0, 0], [280, 0, 1000]])
    expect(click()).toHaveBeenCalled()
  })

  it('sin botón pulsado o perdida la captura, se cancela sin cerrar', () => {
    const { onClose, hook, h } = setup()
    act(() => { h().onPointerDown(ev({ clientX: 300 })) })
    act(() => { h().onPointerMove(ev({ clientX: 250 })) })
    expect(hook.result.current.offset).toBe(-50)
    act(() => { h().onPointerMove(ev({ clientX: 100, buttons: 0 })) })
    expect(hook.result.current.offset).toBe(0)
    act(() => { h().onPointerUp(ev({ clientX: 100, buttons: 0 })) })
    expect(onClose).not.toHaveBeenCalled()

    act(() => { h().onPointerDown(ev({ clientX: 300 })) })
    act(() => { h().onPointerMove(ev({ clientX: 250 })) })
    act(() => { h().onLostPointerCapture(ev({ clientX: 250 })) })
    expect(hook.result.current.offset).toBe(0)
    act(() => { h().onPointerUp(ev({ clientX: 100, buttons: 0, timeStamp: 10 })) })
    expect(onClose).not.toHaveBeenCalled()
  })

  it('la pérdida de captura del enlace tocado (hijo) no anula el deslizamiento', () => {
    const { onClose, hook, h } = setup()
    const drawer = target()
    act(() => { h().onPointerDown(ev({ clientX: 300 }, drawer, {})) })
    act(() => { h().onPointerMove(ev({ clientX: 250 }, drawer, {})) })
    // El navegador pasa la captura implícita del enlace al cajón: el hijo pierde la suya.
    act(() => { h().onLostPointerCapture(ev({ clientX: 250 }, drawer, {})) })
    // Otro puntero tampoco cuenta.
    act(() => { h().onLostPointerCapture(ev({ clientX: 250, pointerId: 7 }, drawer)) })
    expect(hook.result.current.offset).toBe(-50)
    act(() => { h().onPointerMove(ev({ clientX: 150 }, drawer, {})) })
    act(() => { h().onPointerUp(ev({ clientX: 150, buttons: 0, timeStamp: 1000 }, drawer, {})) })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('tras un deslizamiento que no cierra, el clic de teclado no se pierde', () => {
    const { onClose, swipe, click } = setup()
    swipe([[300, 0, 0], [270, 0, 1000]])
    expect(onClose).not.toHaveBeenCalled()
    expect(click(0)).not.toHaveBeenCalled()
  })
})
