'use client'

import React from 'react'
import styles from './styles.module.css'

interface ProgressBarProps {
  /** Porcentaje 0-100 (se limita a ese rango). */
  progress: number
  hidden?: boolean
  /** Etiqueta accesible. */
  label?: string
}

const clamp = (value: number): number =>
  Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0

export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  hidden = false,
  label = 'Progreso'
}) => {
  const value = clamp(progress)
  return (
    <div
      data-testid='progress-bar'
      role='progressbar'
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value)}
      aria-hidden={hidden || undefined}
      className={`${styles.progressBar} ${hidden ? styles.hidden : ''}`}
      style={{ width: `${value}%` }}
    />
  )
}
