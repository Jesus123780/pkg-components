'use client'

import React from 'react'
import styles from './styles.module.css'

export interface BootLoaderProps {
  /** Texto visible bajo la barra. Sin texto se anuncia «Cargando» solo a lectores de pantalla. */
  label?: string
  /** En línea dentro de su contenedor; por defecto cubre la pantalla. */
  inline?: boolean
  /** Inicia la salida (fundido); la capa deja de capturar eventos de inmediato. */
  exiting?: boolean
  /** Puntos animados tras el texto. */
  showDots?: boolean
  className?: string
}

/**
 * Indicador de carga indeterminado: barra fina con desplazamiento continuo y texto centrado.
 * Solo comunica «cargando»; no representa porcentaje ni etapas.
 */
export const BootLoader: React.FC<BootLoaderProps> = ({
  label = '',
  inline = false,
  exiting = false,
  showDots = true,
  className = ''
}) => {
  const rootClass = [
    styles.root,
    inline ? styles.inline : styles.screen,
    exiting ? styles.exiting : '',
    className
  ].filter(Boolean).join(' ')

  return (
    <div
      aria-busy={!exiting}
      aria-hidden={exiting || undefined}
      aria-live='polite'
      className={rootClass}
      data-testid='boot-loader'
      role='status'
    >
      <div className={styles.content}>
        <div aria-hidden='true' className={styles.track}>
          <span className={styles.indicator} />
        </div>
        {label !== ''
          ? (
            <p className={styles.label}>
              {label}
              {showDots && (
                <span aria-hidden='true' className={styles.dots}>
                  <span />
                  <span />
                  <span />
                </span>
              )}
            </p>
            )
          : <span className={styles.srOnly}>Cargando</span>}
      </div>
    </div>
  )
}
