'use client'

import React from 'react'

import styles from './styles.module.css'

export interface AppErrorFallbackProps {
  /** Se conserva por compatibilidad. La pantalla nunca muestra el error capturado. */
  error?: Error | null
  /** Vuelve a intentar renderizar la zona que falló. */
  reset?: () => void
  /** Recarga completa; por defecto `window.location.reload()`. */
  onReload?: () => void
  title?: string
  description?: string
  /** Ocupa todo el alto de la ventana (fallo de la aplicación, no de una sección). */
  fullScreen?: boolean
}

/**
 * Pantalla que reemplaza a una zona de la app cuando su render falla.
 * Explica qué pasó en lenguaje llano y ofrece reintentar o recargar.
 */
export const AppErrorFallback: React.FC<AppErrorFallbackProps> = ({
  reset,
  onReload,
  title = 'No pudimos mostrar esta pantalla',
  description = reset ? 'Inténtalo de nuevo. Si el problema continúa, recarga la página.' : 'Recarga la página para volver a intentarlo.',
  fullScreen = false
}) => {
  const reload = onReload ?? (() => { if (typeof window !== 'undefined') window.location.reload() })

  return (
    <section
      className={fullScreen ? `${styles.root} ${styles.fullScreen}` : styles.root}
      role='alert'
      aria-live='assertive'
    >
      <svg className={styles.illustration} viewBox='0 0 176 132' aria-hidden='true' focusable='false'>
        <ellipse cx='88' cy='116' rx='51' ry='5' fill='currentColor' opacity='.08' />
        <g className={styles.window}>
          <rect x='42' y='21' width='96' height='78' rx='12' fill='currentColor' opacity='.12' transform='rotate(9 90 60)' />
          <g transform='rotate(-5 80 64)' stroke='currentColor' strokeWidth='2.5'>
            <rect x='30' y='26' width='100' height='76' rx='12' className={styles.surface} />
            <path d='M30 48h100' />
            <path d='M43 37h.1m8 0h.1m8 0h.1' strokeWidth='4' strokeLinecap='round' />
            <path d='M49 66h40M49 79h25' strokeWidth='6' strokeLinecap='round' opacity='.2' />
          </g>
        </g>
        <g className={styles.notice}>
          <circle cx='122' cy='88' r='23' fill='currentColor' strokeWidth='4' />
          <path d='M122 77v12m0 9v.1' stroke='white' strokeWidth='5' strokeLinecap='round' />
          <path d='M145 61l6-6m-15 0 2-8m13 23 8-2' stroke='currentColor' strokeWidth='3' strokeLinecap='round' />
        </g>
      </svg>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.description}>{description}</p>
      <div className={styles.actions}>
        {reset && (
          <button className={styles.primary} type='button' onClick={reset}>
            <svg width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
              <path d='M3 4v6h6M3.3 10a9 9 0 1 1 1.1 7' />
            </svg>
            Reintentar
          </button>
        )}
        <button className={reset ? styles.secondary : styles.primary} type='button' onClick={reload}>
          Recargar la página
        </button>
      </div>
    </section>
  )
}

export interface ErrorBoundaryProps {
  children?: React.ReactNode
  /** Vista alterna; por defecto `AppErrorFallback`. */
  fallback?: (props: { error: Error, reset: () => void }) => React.ReactNode
  /** Para registrar el error (consola, telemetría...). */
  onError?: (error: Error, info: React.ErrorInfo) => void
  /** Si alguno cambia tras un fallo (p. ej. la ruta), la zona se vuelve a intentar sola. */
  resetKeys?: readonly unknown[]
  /** Se pasa a `AppErrorFallback` cuando no hay `fallback`. */
  fullScreen?: boolean
}

interface ErrorBoundaryState {
  error: Error | null
}

const keysChanged = (previous: readonly unknown[] = [], next: readonly unknown[] = []): boolean =>
  previous.length !== next.length || previous.some((value, index) => !Object.is(value, next[index]))

/**
 * Límite de errores: si un componente hijo lanza al renderizar, muestra una
 * pantalla de recuperación en lugar de dejar la aplicación en blanco.
 * No captura errores de manejadores de eventos ni de código asíncrono.
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError (error: unknown): ErrorBoundaryState {
    return { error: error instanceof Error ? error : new Error(String(error)) }
  }

  componentDidCatch (error: Error, info: React.ErrorInfo): void {
    // eslint-disable-next-line no-console
    console.error('[ErrorBoundary]', error, info.componentStack)
    this.props.onError?.(error, info)
  }

  componentDidUpdate (previous: ErrorBoundaryProps): void {
    if (this.state.error !== null && keysChanged(previous.resetKeys, this.props.resetKeys)) {
      this.reset()
    }
  }

  reset = (): void => {
    this.setState({ error: null })
  }

  render (): React.ReactNode {
    const { error } = this.state
    if (error === null) return this.props.children
    if (this.props.fallback !== undefined) return this.props.fallback({ error, reset: this.reset })
    return <AppErrorFallback reset={this.reset} fullScreen={this.props.fullScreen} />
  }
}
