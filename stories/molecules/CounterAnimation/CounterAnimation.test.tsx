import { render } from '@testing-library/react'
import React from 'react'

import { CounterAnimation, formatCounterValue, getDecimalSeparator, tokenizeCounterValue } from './index'

/** Formato de importes del POS (es-CO, COP): la animación es solo visual, la cifra no cambia. */
const money = (number: number, digits = 2): string => formatCounterValue({
  number,
  size: '1em',
  locale: 'es-CO',
  formatStyle: 'currency',
  currency: 'COP',
  minimumFractionDigits: digits,
  maximumFractionDigits: digits
}).replace(/\u00a0/g, ' ')

describe('CounterAnimation · precisión monetaria', () => {
  it.each([
    [0, '$ 0,00'],
    [0.01, '$ 0,01'],
    [0.99, '$ 0,99'],
    [1234.56, '$ 1.234,56'],
    [-21420.75, '-$ 21.420,75'],
    [12483336000.25, '$ 12.483.336.000,25']
  ])('%p → %s con dos decimales', (value, expected) => {
    expect(money(value)).toBe(expected)
  })

  it('cero decimales oculta los centavos (por eso no se usa en importes)', () => {
    expect(money(1234.56, 0)).toBe('$ 1.235')
  })

  it('porcentaje con decimales y cantidades fraccionarias', () => {
    expect(formatCounterValue({ number: 44.444, size: '1em', locale: 'es-CO', minimumFractionDigits: 2, maximumFractionDigits: 2 })).toBe('44,44')
    expect(formatCounterValue({ number: 2.5, size: '1em', locale: 'es-CO', minimumFractionDigits: 0, maximumFractionDigits: 3 })).toBe('2,5')
  })

  it('valores no finitos muestran el marcador, nunca NaN/Infinity', () => {
    expect(formatCounterValue({ number: Number.NaN, size: '1em' })).toBe('—')
    expect(formatCounterValue({ number: Number.POSITIVE_INFINITY, size: '1em' })).toBe('—')
  })

  it('tokeniza centavos como dígitos fraccionarios estables', () => {
    const tokens = tokenizeCounterValue(money(1234.56), getDecimalSeparator('es-CO', true))
    expect(tokens.filter(t => t.key.startsWith('fraction-')).map(t => t.char)).toEqual(['5', '6'])
  })

  it('el texto accesible conserva la cifra exacta', () => {
    const { container } = render(
      <CounterAnimation number={-21420.75} size='24px' locale='es-CO' formatStyle='currency' currency='COP'
        minimumFractionDigits={2} maximumFractionDigits={2} animated={false} />
    )
    expect(container.textContent?.replace(/\u00a0/g, ' ')).toContain('-$ 21.420,75')
  })
})
