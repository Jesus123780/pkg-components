import { act, fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { Toast, ToastPosition } from './index'

// jsdom no implementa PointerEvent (mismo sustituto que SwipeableCard.test.tsx).
beforeAll(() => {
  if (typeof window.PointerEvent !== 'undefined') return
  function MockPointerEvent (type: string, init: PointerEventInit = {}): MouseEvent {
    const event = new MouseEvent(type, init)
    Object.defineProperties(event, {
      pointerId: { value: init.pointerId ?? 1 },
      pointerType: { value: init.pointerType ?? 'mouse' },
      isPrimary: { value: init.isPrimary ?? true }
    })
    return event
  }
  Object.defineProperty(window, 'PointerEvent', { configurable: true, value: MockPointerEvent })
})

describe('Toast — persistent', () => {
  beforeEach(() => { jest.useFakeTimers() })
  afterEach(() => { jest.useRealTimers() })

  it('auto-deletes ordinary toasts but keeps a persistent one until it is closed', () => {
    const deleteToast = jest.fn()
    const now = Date.now()
    render(
      <Toast
        autoDelete
        autoDeleteTime={1000}
        deleteToast={deleteToast}
        toastList={[
          { id: 'ordinary', title: 'Guardado', description: 'Listo', createdAt: now, sequence: 1 },
          { id: 'sticky', title: 'Inicio de sesión', description: 'Valeria inició sesión', createdAt: now, sequence: 2, persistent: true }
        ]}
        usePortal={false}
      />
    )

    for (let i = 0; i < 60; i++) act(() => { jest.advanceTimersByTime(1000) })

    const deleted = deleteToast.mock.calls.map(([id]) => id)
    expect(deleted).toContain('ordinary')
    expect(deleted).not.toContain('sticky')
  })
})

describe('Toast — pausa', () => {
  beforeEach(() => { jest.useFakeTimers() })
  afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks() })

  const wait = (ms: number): void => act(() => { jest.advanceTimersByTime(ms) })
  const setup = (): { deleteToast: jest.Mock, view: (autoDelete?: boolean, persistent?: boolean) => React.JSX.Element, rerender: (ui: React.ReactNode) => void, content: HTMLElement } => {
    const deleteToast = jest.fn()
    const createdAt = Date.now()
    const view = (autoDelete = true, persistent = false): React.JSX.Element => (
      <Toast
        autoDelete={autoDelete}
        autoDeleteTime={10000}
        deleteToast={deleteToast}
        toastList={[{ id: 'a', title: 'Guardado', description: 'Listo', createdAt, sequence: 1, persistent }]}
        usePortal={false}
      />
    )
    const { rerender } = render(view())
    wait(1000)
    return { deleteToast, view, rerender, content: screen.getByText('Guardado') }
  }

  const pointer = { pointerId: 1, isPrimary: true, button: 0, buttons: 1, clientY: 100 }
  const card = (): HTMLElement => screen.getByRole('group', { name: 'Notificación: Guardado' })
  // Por tramos: la salida solo avanza cuando React aplica el estado de cada paso.
  const waitSeconds = (seconds: number): void => { for (let i = 0; i < seconds; i++) wait(1000) }
  const shortSwipe = (pointerType: 'mouse' | 'touch', end: 'pointerUp' | 'pointerCancel' = 'pointerUp'): void => {
    fireEvent.pointerDown(card(), { ...pointer, pointerType, clientX: 200 })
    fireEvent.pointerMove(card(), { ...pointer, pointerType, clientX: 180 })
    expect(card().getAttribute('data-state')).toBe('dragging')
    fireEvent[end](card(), { ...pointer, pointerType, buttons: 0, clientX: 180 })
  }
  // jsdom no distingue el origen del foco.
  const focusFrom = (origin: 'keyboard' | 'press'): void => {
    const element = card()
    const matches = element.matches.bind(element)
    jest.spyOn(element, 'matches').mockImplementation((selector: string) =>
      selector === ':focus-visible' ? origin === 'keyboard' : matches(selector))
    act(() => { element.focus() })
  }

  it('volver a pausar no descuenta el tiempo que ya estuvo en pausa', () => {
    const { deleteToast, content } = setup()
    fireEvent.pointerOver(content)
    wait(8500)
    shortSwipe('mouse')
    fireEvent.pointerOut(content)
    waitSeconds(5)
    expect(deleteToast).not.toHaveBeenCalled()
    waitSeconds(10)
    expect(deleteToast).toHaveBeenCalledTimes(1)
  })

  it.each(['pointerUp', 'pointerCancel'] as const)('terminar un swipe (%s) con el ratón encima no reanuda el conteo', (end) => {
    const { deleteToast, content } = setup()
    fireEvent.pointerOver(content, { pointerType: 'mouse' })
    shortSwipe('mouse', end)
    waitSeconds(30)
    expect(deleteToast).not.toHaveBeenCalled()
    fireEvent.pointerOut(content, { pointerType: 'mouse' })
    waitSeconds(15)
    expect(deleteToast).toHaveBeenCalledTimes(1)
  })

  it('con foco de teclado dentro no reanuda al terminar el swipe ni al salir el ratón, solo al perderlo', () => {
    const { deleteToast, content } = setup()
    focusFrom('keyboard')
    fireEvent.pointerOver(content, { pointerType: 'mouse' })
    shortSwipe('mouse')
    fireEvent.pointerOut(content, { pointerType: 'mouse' })
    waitSeconds(30)
    expect(deleteToast).not.toHaveBeenCalled()
    act(() => { card().blur() })
    waitSeconds(15)
    expect(deleteToast).toHaveBeenCalledTimes(1)
  })

  it('reanuda si la ventana pierde el foco aunque la tarjeta siga siendo el elemento activo', () => {
    const { deleteToast } = setup()
    focusFrom('keyboard')
    fireEvent.blur(card())
    expect(document.activeElement).toBe(card())
    waitSeconds(15)
    expect(deleteToast).toHaveBeenCalledTimes(1)
  })

  it('perder el foco con el ratón encima tampoco reanuda', () => {
    const { deleteToast, content } = setup()
    fireEvent.pointerOver(content, { pointerType: 'mouse' })
    focusFrom('keyboard')
    act(() => { card().blur() })
    waitSeconds(30)
    expect(deleteToast).not.toHaveBeenCalled()
  })

  it.each(['pointerUp', 'pointerCancel'] as const)('en táctil reanuda tras el swipe (%s) aunque un toque dejara el foco en la tarjeta', (end) => {
    const { deleteToast, content } = setup()
    fireEvent.pointerOver(content, { pointerType: 'touch' })
    focusFrom('press')
    // Sin pointerleave: el fin del gesto basta para reanudar.
    shortSwipe('touch', end)
    waitSeconds(15)
    expect(deleteToast).toHaveBeenCalledTimes(1)
  })

  it('un toque que enfoca la tarjeta no la deja abierta', () => {
    const { deleteToast, content } = setup()
    fireEvent.pointerOver(content, { pointerType: 'touch' })
    fireEvent.pointerOut(content, { pointerType: 'touch' })
    focusFrom('press')
    waitSeconds(15)
    expect(deleteToast).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['autoDelete', [false, false]],
    ['persistent', [true, true]]
  ] as const)('un plazo nuevo tras alternar %s descarta la pausa anterior', (_name, [autoDelete, persistent]) => {
    const { deleteToast, view, rerender, content } = setup()
    fireEvent.pointerOver(content)
    rerender(view(autoDelete, persistent))
    rerender(view())
    wait(5000)
    shortSwipe('mouse')
    fireEvent.pointerOut(content)
    // Quedan 4 s del plazo nuevo, no los 9 s de la pausa anterior.
    waitSeconds(7)
    expect(deleteToast).toHaveBeenCalledTimes(1)
  })
})

describe('Toast — pausa de un aviso que se desmonta', () => {
  beforeEach(() => { jest.useFakeTimers() })
  afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks() })

  interface Item { id: string, title: string, description: string, createdAt: number, sequence: number }
  const setup = (): { content: HTMLElement, waitSeconds: (seconds: number) => void, add: (count: number) => void, deletions: () => number } => {
    const deleteToast = jest.fn()
    const item = (id: string, sequence: number): Item =>
      ({ id, title: id, description: 'Listo', createdAt: Date.now(), sequence })
    const first = item('primero', 1)
    const view = (toastList: Item[]): React.JSX.Element => (
      <Toast
        autoDelete
        autoDeleteTime={4000}
        deleteToast={deleteToast}
        maxVisible={5}
        toastList={toastList}
        usePortal={false}
      />
    )
    const { rerender } = render(view([first]))
    const content = screen.getByText('primero')
    const waitSeconds = (seconds: number): void => {
      for (let i = 0; i < seconds; i++) act(() => { jest.advanceTimersByTime(1000) })
    }
    return {
      content,
      waitSeconds,
      // `count` avisos nuevos: con 5 el primero deja de caber en la pila.
      add: (count: number) => { rerender(view([first, ...Array.from({ length: count }, (_, i) => item(`nuevo ${i}`, i + 2))])) },
      deletions: () => deleteToast.mock.calls.filter(([id]) => id === 'primero').length
    }
  }

  it.each(['mouse', 'touch'])('se cierra una vez aunque se desmonte con el puntero (%s) encima', (pointerType) => {
    const { content, add, waitSeconds, deletions } = setup()
    fireEvent.pointerOver(content, { pointerType })
    add(5)
    expect(content.isConnected).toBe(false)
    waitSeconds(30)
    expect(deletions()).toBe(1)
  })

  it('se cierra una vez aunque se desmonte con el foco de teclado dentro', () => {
    const { content, add, waitSeconds, deletions } = setup()
    const card = screen.getByRole('group', { name: 'Notificación: primero' })
    jest.spyOn(card, 'matches').mockReturnValue(true)
    act(() => { card.focus() })
    add(5)
    expect(content.isConnected).toBe(false)
    waitSeconds(30)
    expect(deletions()).toBe(1)
  })

  it('sigue en pausa si llegan avisos y continúa visible bajo el ratón', () => {
    const { content, add, waitSeconds, deletions } = setup()
    fireEvent.pointerOver(content, { pointerType: 'mouse' })
    add(4)
    expect(content.isConnected).toBe(true)
    waitSeconds(30)
    expect(deletions()).toBe(0)
  })
})

describe('Toast — enlace', () => {
  it('muestra el enlace dentro del mensaje y cierra el aviso al abrirlo', () => {
    jest.useFakeTimers()
    const deleteToast = jest.fn()
    render(<Toast deleteToast={deleteToast} usePortal={false} toastList={[{ id: 'a', title: 'Venta sin productos', description: 'Usa «Cancelar venta».', link: { text: 'Cancelar venta', href: '/cancelar' }, createdAt: Date.now(), sequence: 1 }]} />)
    const link = screen.getByRole('link', { name: 'Cancelar venta' })
    expect(link.getAttribute('href')).toBe('/cancelar')
    link.addEventListener('click', event => { event.preventDefault() })
    fireEvent.click(link)
    act(() => { jest.advanceTimersByTime(2000) })
    expect(deleteToast).toHaveBeenCalledWith('a')
    jest.useRealTimers()
  })
})

describe('Toast — posición', () => {
  it('usa la posición global cuando el aviso no define la suya y la mueve al cambiarla', () => {
    const toastList = [{ id: 'a', title: 'Guardado', description: 'Listo', position: null, createdAt: Date.now(), sequence: 1 }]
    const { container, rerender } = render(
      <Toast position={ToastPosition['top-left']} toastList={toastList} usePortal={false} />
    )
    expect(container.querySelector('.top-left')).not.toBeNull()

    rerender(<Toast position={ToastPosition['bottom-right']} toastList={toastList} usePortal={false} />)
    expect(container.querySelector('.top-left')).toBeNull()
    expect(container.querySelector('.bottom-right')).not.toBeNull()
  })
})

describe('Toast — capa', () => {
  it('con un aviso nuevo vuelve a ser el último nodo de <body>, sobre los modales montados después', () => {
    const { rerender } = render(<Toast deleteToast={jest.fn()} toastList={[]} usePortal />)
    const root = document.querySelector('[data-toast-portal]')
    const modal = document.body.appendChild(document.createElement('div'))
    rerender(<Toast deleteToast={jest.fn()} toastList={[{ id: 'a', title: 'Error', description: 'x', createdAt: Date.now(), sequence: 1 }]} usePortal />)
    expect(document.body.lastElementChild).toBe(root)
    modal.remove()
  })
})
