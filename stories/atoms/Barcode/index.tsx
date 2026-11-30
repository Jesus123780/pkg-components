import React, { useMemo } from 'react'

import styles from './styles.module.css'

/**
 * Patrones Code 128 (anchos barra/espacio alternados, 11 módulos; Stop = 13).
 * Índice = valor del símbolo. 103 Start A, 104 Start B, 105 Start C, 106 Stop.
 */
const PATTERNS = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112'
]

const START_B = 104
const START_C = 105
const STOP = 106

/**
 * Codifica `value` en Code 128: set C (pares de dígitos) si es numérico de longitud par,
 * set B en otro caso. Devuelve null si contiene caracteres fuera de ASCII imprimible.
 */
export const encodeCode128 = (value: string): number[] | null => {
  if (value === '' || !/^[\x20-\x7E]+$/.test(value)) return null
  const useC = /^\d+$/.test(value) && value.length % 2 === 0
  const codes: number[] = [useC ? START_C : START_B]
  if (useC) {
    for (let index = 0; index < value.length; index += 2) {
      codes.push(Number(value.slice(index, index + 2)))
    }
  } else {
    for (const char of value) codes.push(char.charCodeAt(0) - 32)
  }
  const checksum = codes.reduce((sum, code, index) => sum + code * (index === 0 ? 1 : index), 0) % 103
  codes.push(checksum, STOP)
  return codes
}

export interface BarcodeProps {
  value: string
  /** Alto de las barras en px. */
  height?: number
  /** Ancho del módulo más estrecho en px. */
  moduleWidth?: number
  /** Muestra el texto bajo las barras. */
  showValue?: boolean
  className?: string
}

/** Código de barras Code 128 en SVG (legible por lectores tipo pistola). */
export const Barcode: React.FC<BarcodeProps> = ({
  value,
  height = 40,
  moduleWidth = 1.4,
  showValue = true,
  className = ''
}) => {
  const bars = useMemo(() => {
    const codes = encodeCode128(String(value ?? '').trim())
    if (codes == null) return null
    const rects: Array<{ x: number, width: number }> = []
    let x = 10 // zona de silencio
    for (const code of codes) {
      const pattern = PATTERNS[code]
      for (let index = 0; index < pattern.length; index++) {
        const width = Number(pattern[index])
        if (index % 2 === 0) rects.push({ x, width })
        x += width
      }
    }
    return { rects, modules: x + 10 }
  }, [value])

  if (bars == null) return null

  return (
    <figure className={`${styles.barcode} ${className}`} aria-label={`Código de barras ${value}`} role='img'>
      <svg
        aria-hidden='true'
        height={height}
        preserveAspectRatio='none'
        shapeRendering='crispEdges'
        viewBox={`0 0 ${bars.modules} ${height}`}
        width={bars.modules * moduleWidth}
      >
        <rect fill='#fff' height={height} width={bars.modules} x={0} y={0} />
        {bars.rects.map(rect => (
          <rect fill='#000' height={height} key={rect.x} width={rect.width} x={rect.x} y={0} />
        ))}
      </svg>
      {showValue && <figcaption className={styles.value}>{value}</figcaption>}
    </figure>
  )
}
