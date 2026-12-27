import { measureUnitInfo, perUnitSuffix, quantityWithUnit } from './measureUnit'

describe('measureUnit', () => {
  it.each([null, undefined, '', 'PIEDRA', 'toString'])('sin unidad conocida (%s) no agrega nada', unit => {
    expect(measureUnitInfo(unit)).toBeNull()
    expect(perUnitSuffix(unit)).toBe('')
    expect(quantityWithUnit(3, unit)).toBe('3')
  })

  it('acompaña precio y cantidad', () => {
    expect(perUnitSuffix('POUND')).toBe(' / lb')
    expect(quantityWithUnit(2, 'KILOGRAM')).toBe('2 kg')
    expect([quantityWithUnit(1, 'BOX'), quantityWithUnit(2, 'BOX'), quantityWithUnit(3, 'PAIR')]).toEqual(['1 caja', '2 cajas', '3 pares'])
  })
})
