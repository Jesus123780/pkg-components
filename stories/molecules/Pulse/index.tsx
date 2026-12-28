'use client'

import { Row } from '../../atoms'
import styles from './Pulse.module.css'

/** Solo elementos en línea: puede ir dentro de un botón (encabezado de `Options`). */
export function Pulse ({ active }: { readonly active: boolean }) {
  return (
    <Row as='span' className={styles.wrapper} justifyContent='center'>
      <span
        className={`${styles.dot} ${
          active ? styles.dotActive : styles.dotInactive
        }`}
      >
        {active && <span className={styles.ping} />}
      </span>

      <span className={`${styles.label} ${active ? styles.labelActive : styles.labelInactive}`}>
        {active ? 'Conectado' : 'Desconectado'}
      </span>
    </Row>
  )
}
