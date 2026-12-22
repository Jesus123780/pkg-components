import { PHONE_MAX_SHORT_SIDE, SPLIT_MIN_WIDTH, nextCompactView, resolveSalesComposition } from './sales-composition'

describe('resolveSalesComposition', () => {
  it.each([
    [320, 320], [360, 360], [375, 375], [390, 390], [412, 412], [480, 480]
  ])('teléfono vertical %ipx → compact', (containerWidth, deviceShortSide) => {
    expect(resolveSalesComposition({ containerWidth, deviceShortSide })).toBe('compact')
  })

  it('un teléfono en horizontal sigue en compact aunque el ancho supere el mínimo', () => {
    expect(resolveSalesComposition({ containerWidth: 915, deviceShortSide: 412 })).toBe('compact')
  })

  it.each([
    [880, 800], [1024, 768], [1280, 800], [1366, 768], [1920, 1080]
  ])('tablet y escritorio %ipx conservan split', (containerWidth, deviceShortSide) => {
    expect(resolveSalesComposition({ containerWidth, deviceShortSide })).toBe('split')
  })

  it('tablet vertical (768–879 px): las dos columnas no caben, usa compact', () => {
    expect(resolveSalesComposition({ containerWidth: 768, deviceShortSide: 768 })).toBe('compact')
    expect(resolveSalesComposition({ containerWidth: 834, deviceShortSide: 834 })).toBe('compact')
  })

  it('un contenedor angosto en una pantalla grande usa compact (ventana reducida o variante embebida)', () => {
    expect(resolveSalesComposition({ containerWidth: SPLIT_MIN_WIDTH - 1, deviceShortSide: 1080 })).toBe('compact')
    expect(resolveSalesComposition({ containerWidth: SPLIT_MIN_WIDTH, deviceShortSide: 1080 })).toBe('split')
  })

  it('el límite del dispositivo es exclusivo', () => {
    expect(resolveSalesComposition({ containerWidth: 1024, deviceShortSide: PHONE_MAX_SHORT_SIDE })).toBe('split')
    expect(resolveSalesComposition({ containerWidth: 1024, deviceShortSide: PHONE_MAX_SHORT_SIDE - 1 })).toBe('compact')
  })

  it('sin medidas válidas conserva split (servidor, contenedor oculto)', () => {
    expect(resolveSalesComposition({ containerWidth: null, deviceShortSide: null })).toBe('split')
    expect(resolveSalesComposition({ containerWidth: 0, deviceShortSide: Number.NaN })).toBe('split')
  })
})

describe('nextCompactView', () => {
  it('abre y cierra el carrito', () => {
    expect(nextCompactView('catalog', { type: 'OPEN_CART' })).toBe('cart')
    expect(nextCompactView('cart', { type: 'BACK_TO_CATALOG' })).toBe('catalog')
  })

  it('un carrito vaciado vuelve al catálogo y una venta retomada muestra el carrito', () => {
    expect(nextCompactView('cart', { type: 'CART_EMPTIED' })).toBe('catalog')
    expect(nextCompactView('catalog', { type: 'CART_RESTORED' })).toBe('cart')
  })

  it('es idempotente: repetir un evento no cambia el resultado', () => {
    expect(nextCompactView(nextCompactView('catalog', { type: 'OPEN_CART' }), { type: 'OPEN_CART' })).toBe('cart')
    expect(nextCompactView(nextCompactView('cart', { type: 'CART_EMPTIED' }), { type: 'CART_EMPTIED' })).toBe('catalog')
  })
})
