import React from 'react'

import { measureUnitInfo } from '../../../utils/measureUnit'
import styles from './styles.module.css'

interface MeasureUnitLabelProps {
  /** Código de la unidad (KILOGRAM, POUND…); sin ella no se pinta nada. */
  unit?: string | null
}

/** « / lb» junto a un precio por unidad. */
export const MeasureUnitLabel = ({ unit }: MeasureUnitLabelProps): React.ReactElement | null => {
  const info = measureUnitInfo(unit)
  return info === null ? null : <span className={styles.label} title={`Precio por ${info.name}`}>{` / ${info.short}`}</span>
}
