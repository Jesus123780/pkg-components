'use client'

import React from 'react'
import styles from './Loader.module.css'

export interface LoadingButtonProps {
  /** Color del trazo. Usa un token (`getGlobalStyle('--color-primary-red')`) o `currentColor`. */
  color?: string
  /** Lado del spinner en px. */
  size?: number
}

/**
 * Spinner circular para estados de carga. No es un botón: se coloca dentro de un botón
 * (sustituyendo su contenido) o junto a un texto. Con `Button` del design system usa su prop `loading`.
 * Expone `role="status"` para anunciar la carga a lectores de pantalla.
 */
export const LoadingButton: React.FC<LoadingButtonProps> = ({
  color = '#1a73e8', // Google blue
  size = 24,
}) => {
  return (
    <div
      className={styles.loader}
      style={{ width: size, height: size }}
      aria-label="Loading"
      role="status"
    >
      <svg
        className={styles.spinner}
        viewBox="25 25 50 50"
      >
        <circle
          className={styles.path}
          cx="50"
          cy="50"
          r="20"
          fill="none"
          stroke={color}
          strokeWidth="4"
        />
      </svg>
    </div>
  )
}
