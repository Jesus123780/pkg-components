'use client'

import React, { useEffect, useState } from 'react'
import styles from './styles.module.css'

export interface AnimationsNumberProps {
  /** Valor a mostrar. Cada dígito rueda hasta su valor; el resto de caracteres (`.`, `,`, `$`) queda fijo. */
  text?: string
  /** Duración del giro de cada dígito, en milisegundos. */
  duration?: number
  /** Retardo entre dígitos consecutivos (de derecha a izquierda), en milisegundos. */
  stagger?: number
  className?: string
}

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
const isDigit = (char: string): boolean => char >= '0' && char <= '9'

/**
 * Número animado tipo odómetro: al montar, cada dígito rueda desde 0 hasta su valor; al cambiar `text`,
 * rueda desde el valor anterior. Hereda tipografía, tamaño y color del contenedor y usa cifras tabulares
 * para que el ancho no salte. Con `prefers-reduced-motion` muestra el valor sin movimiento.
 * El valor completo se expone una sola vez a tecnologías de asistencia.
 */
export const AnimationsNumber: React.FC<AnimationsNumberProps> = ({
  text = '0.00',
  duration = 900,
  stagger = 70,
  className
}) => {
  // Primer pintado en 0 para que el montaje también anime hacia el valor.
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const frame = requestAnimationFrame(() => { setReady(true) })
    return () => { cancelAnimationFrame(frame) }
  }, [])

  const chars = text.split('')

  return (
    <span className={`${styles.root} ${className ?? ''}`}>
      <span className={styles.sr_only}>{text}</span>
      <span className={styles.visual} aria-hidden='true'>
        {chars.map((char, index) => {
          // Clave por posición desde la derecha: unidades, decenas… conservan su columna al cambiar la longitud.
          const position = chars.length - index
          if (!isDigit(char)) {
            return <span key={`s-${position}`} className={styles.symbol}>{char}</span>
          }
          const digit = ready ? Number(char) : 0
          return (
            <span key={`d-${position}`} className={styles.column} data-digit={char}>
              <span
                className={styles.reel}
                style={{
                  transform: `translateY(-${digit * 10}%)`,
                  transitionDuration: `${duration}ms`,
                  transitionDelay: `${(position - 1) * stagger}ms`
                }}
              >
                {DIGITS.map((value) => <span key={value}>{value}</span>)}
              </span>
            </span>
          )
        })}
      </span>
    </span>
  )
}
