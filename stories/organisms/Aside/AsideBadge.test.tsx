import React from 'react'
import { act, render } from '@testing-library/react'
import {
  AsideBadgeView,
  aggregateBadges,
  badgeDescription,
  badgeKey,
  formatBadgeCount,
  isBadgeVisible,
  resolveBadge
} from './AsideBadge'

describe('AsideBadge helpers', () => {
  it('normaliza rutas y href a la misma clave', () => {
    expect(badgeKey('/orders')).toBe('orders')
    expect(badgeKey('orders/')).toBe('orders')
    expect(badgeKey('management?tab=roles')).toBe('management?tab=roles')
    expect(badgeKey(undefined)).toBe('')
  })

  it('ignora contadores vacíos, negativos o no finitos', () => {
    expect(isBadgeVisible({ count: 0 })).toBe(false)
    expect(isBadgeVisible({ count: -2 })).toBe(false)
    expect(isBadgeVisible({ count: Number.NaN })).toBe(false)
    expect(isBadgeVisible({ count: 0, dot: true })).toBe(true)
    expect(resolveBadge({ orders: { count: 0 } }, '/orders')).toBeUndefined()
    expect(resolveBadge({ orders: { count: 3 } }, '/orders')).toEqual({ count: 3 })
  })

  it('limita el número visible', () => {
    expect(formatBadgeCount(5)).toBe('5')
    expect(formatBadgeCount(120)).toBe('99+')
    expect(formatBadgeCount(12, 9)).toBe('9+')
    // Un tope no finito no puede producir «NaN+» ni «Infinity+».
    expect(formatBadgeCount(150, Number.NaN)).toBe('99+')
    expect(formatBadgeCount(150, Number.POSITIVE_INFINITY)).toBe('99+')
    expect(formatBadgeCount(50, Number.NaN)).toBe('50')
  })

  it('describe el badge para lectores de pantalla', () => {
    expect(badgeDescription({ count: 3, label: 'pedidos nuevos' })).toBe('3 pedidos nuevos')
    expect(badgeDescription({ count: 1 })).toBe('1 novedad')
    expect(badgeDescription({ dot: true, label: 'Notificaciones desactivadas' })).toBe('Notificaciones desactivadas')
    expect(badgeDescription({ count: 0 })).toBe('')
    // Un label vacío usa el texto por defecto.
    expect(badgeDescription({ count: 2, label: '' })).toBe('2 novedades')
    expect(badgeDescription({ dot: true, label: '' })).toBe('Requiere atención')
  })

  it('suma los submódulos y conserva el tono más urgente', () => {
    expect(aggregateBadges([{ count: 2, tone: 'warning' }, undefined, { count: 1, tone: 'brand' }]))
      .toEqual({ count: 3, tone: 'brand', label: 'novedades' })
    expect(aggregateBadges([{ dot: true, tone: 'warning' }, { dot: true, tone: 'warning', label: 'Sin impresora' }])).toEqual({ dot: true, tone: 'warning', label: 'Requiere atención' })
    expect(aggregateBadges([{ count: 2, label: 'pedidos nuevos' }])).toEqual({ count: 2, label: 'pedidos nuevos' })
    expect(aggregateBadges([undefined, { count: 0 }])).toBeUndefined()
    // Un aviso + un contador de 1 suman «1 novedad» (singular).
    const single = aggregateBadges([{ dot: true }, { count: 1 }])
    expect(single).toEqual({ count: 1, tone: 'brand', label: 'novedad' })
    expect(badgeDescription(single)).toBe('1 novedad')
    expect(aggregateBadges([{ dot: true }, { count: 1 }], 'avisos')).toEqual({ count: 1, tone: 'brand', label: 'avisos' })
  })

  it('no mezcla avisos informativos (neutral/success) con los que piden atención', () => {
    // 40 ventas neutrales + aviso ámbar: queda solo el aviso, tal cual.
    expect(aggregateBadges([{ count: 40, tone: 'neutral', label: 'ventas' }, { dot: true, tone: 'warning', label: 'Sin impresora' }]))
      .toEqual({ dot: true, tone: 'warning', label: 'Sin impresora' })
    // 3 pedidos + 40 ventas neutrales: «3 pedidos nuevos», no «43 novedades».
    expect(aggregateBadges([{ count: 3, tone: 'brand', label: 'pedidos nuevos' }, { count: 40, tone: 'neutral' }, { count: 5, tone: 'success' }]))
      .toEqual({ count: 3, tone: 'brand', label: 'pedidos nuevos' })
    expect(aggregateBadges([{ count: 4, tone: 'neutral' }, { dot: true, tone: 'success' }])).toBeUndefined()
  })

  it('con etiquetas distintas no suma: devuelve un punto del tono más urgente', () => {
    expect(aggregateBadges([{ count: 3, label: 'pedidos nuevos' }, { count: 2, tone: 'warning', label: 'cancelaciones' }]))
      .toEqual({ dot: true, tone: 'brand', label: 'Requiere atención' })
    expect(aggregateBadges([{ count: 3, tone: 'warning', label: 'pedidos' }, { count: 2, tone: 'warning', label: 'pedidos' }]))
      .toEqual({ count: 5, tone: 'warning', label: 'pedidos' })
  })
})

describe('AsideBadgeView', () => {
  beforeEach(() => { jest.useFakeTimers() })
  afterEach(() => { jest.useRealTimers() })

  it('es decorativo y marca el aumento del contador', () => {
    const { container, rerender } = render(<AsideBadgeView badge={{ count: 1 }} />)
    const badge = container.firstElementChild as HTMLElement
    expect(badge.getAttribute('aria-hidden')).toBe('true')
    expect(badge.textContent).toBe('1')
    expect(badge.className).not.toMatch(/bump/)

    rerender(<AsideBadgeView badge={{ count: 2 }} />)
    expect((container.firstElementChild as HTMLElement).className).toMatch(/bump/)
    act(() => { jest.advanceTimersByTime(800) })
    expect((container.firstElementChild as HTMLElement).className).not.toMatch(/bump/)

    rerender(<AsideBadgeView badge={{ count: 1 }} />)
    expect((container.firstElementChild as HTMLElement).className).not.toMatch(/bump/)
  })

  it('con bumpOnIncrease:false no marca el aumento', () => {
    const { container, rerender } = render(<AsideBadgeView badge={{ count: 1, bumpOnIncrease: false }} />)
    rerender(<AsideBadgeView badge={{ count: 5, bumpOnIncrease: false }} />)
    const badge = container.firstElementChild as HTMLElement
    expect(badge.textContent).toBe('5')
    expect(badge.className).not.toMatch(/bump/)
  })

  it('si sube y baja antes de que acabe la animación, no queda marcado', () => {
    const { container, rerender } = render(<AsideBadgeView badge={{ count: 1 }} />)
    rerender(<AsideBadgeView badge={{ count: 2 }} />)
    expect((container.firstElementChild as HTMLElement).className).toMatch(/bump/)
    act(() => { jest.advanceTimersByTime(200) })
    rerender(<AsideBadgeView badge={{ count: 1 }} />)
    act(() => { jest.advanceTimersByTime(1000) })
    expect((container.firstElementChild as HTMLElement).className).not.toMatch(/bump/)
  })

  it('no pinta nada sin contador ni aviso', () => {
    const { container } = render(<AsideBadgeView badge={{ count: 0 }} />)
    expect(container.firstChild).toBeNull()
  })
})
