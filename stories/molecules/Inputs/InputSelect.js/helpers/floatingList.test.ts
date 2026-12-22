import { resolveFloatingListPlacement } from './floatingList'

const anchor = { top: 100, bottom: 136, left: 40, width: 220 }

describe('resolveFloatingListPlacement', () => {
  it('abre debajo del campo cuando la lista cabe', () => {
    expect(resolveFloatingListPlacement(anchor, 180, 800)).toEqual({ top: 142, left: 40, width: 220, maxHeight: 650 })
  })

  it('abre encima cuando abajo no cabe y arriba hay más espacio', () => {
    const low = { top: 600, bottom: 636, left: 40, width: 220 }
    expect(resolveFloatingListPlacement(low, 180, 700)).toEqual({ top: 414, left: 40, width: 220, maxHeight: 586 })
  })

  it('limita la altura al espacio disponible sin salirse de la ventana', () => {
    const placement = resolveFloatingListPlacement(anchor, 900, 500)
    expect(placement.top).toBe(142)
    expect(placement.maxHeight).toBe(350)
  })

  it('conserva una altura mínima útil en ventanas muy bajas', () => {
    expect(resolveFloatingListPlacement(anchor, 400, 200).maxHeight).toBe(120)
  })
})
