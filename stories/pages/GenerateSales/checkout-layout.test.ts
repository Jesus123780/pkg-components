import {
  CHECKOUT_LAYOUT_DEFAULT, CHECKOUT_WIDTH, expandedCheckoutWidth, isCheckoutFullscreen,
  maxCheckoutWidth, parseCheckoutLayout, resolveCheckoutWidth
} from './checkout-layout'

describe('checkout-layout', () => {
  it('por defecto: compacto (familiar para los comercios actuales) y modo clásico', () => {
    expect(resolveCheckoutWidth(CHECKOUT_LAYOUT_DEFAULT, 1366)).toBe(CHECKOUT_WIDTH.compact)
    expect(CHECKOUT_LAYOUT_DEFAULT.mode).toBe('classic')
  })

  it('expandido entre 720 y 960 según la ventana, sin pasar del máximo', () => {
    expect(expandedCheckoutWidth(1920)).toBe(960)
    expect(expandedCheckoutWidth(1366)).toBe(847)
    expect(expandedCheckoutWidth(1024)).toBe(720)
    expect(expandedCheckoutWidth(760)).toBe(maxCheckoutWidth(760))
  })

  it('acota el ancho guardado a la ventana actual', () => {
    expect(resolveCheckoutWidth({ width: 1100, mode: 'classic' }, 1024)).toBe(976)
    expect(resolveCheckoutWidth({ width: 300, mode: 'classic' }, 1366)).toBe(CHECKOUT_WIDTH.min)
  })

  it('pantalla completa en móvil', () => {
    expect(isCheckoutFullscreen(390)).toBe(true)
    expect(resolveCheckoutWidth({ width: 900, mode: 'agile' }, 390)).toBe(390)
    expect(isCheckoutFullscreen(768)).toBe(false)
  })

  it('preferencia guardada inválida vuelve al valor por defecto', () => {
    expect(parseCheckoutLayout(null)).toEqual(CHECKOUT_LAYOUT_DEFAULT)
    expect(parseCheckoutLayout({ width: 'x', mode: 'turbo' })).toEqual(CHECKOUT_LAYOUT_DEFAULT)
    expect(parseCheckoutLayout({ width: 5000, mode: 'agile' })).toEqual({ width: null, mode: 'agile' })
    expect(parseCheckoutLayout({ width: 640.4, mode: 'classic' })).toEqual({ width: 640, mode: 'classic' })
  })
})
