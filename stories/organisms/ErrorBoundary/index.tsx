'use client'

import React from 'react'

import { Button } from '../../atoms/Button'
import { EmptyData } from '../../molecules/EmptyData'
import styles from './styles.module.css'

export interface AppErrorFallbackProps {
  /** Error capturado (se muestra solo en «Detalle técnico»). */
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
  error = null,
  reset,
  onReload,
  title = 'Algo salió mal en esta pantalla',
  description = 'Ocurrió un error inesperado. Puedes reintentar; si se repite, recarga la página.',
  fullScreen = false
}) => {
  const reload = onReload ?? (() => { if (typeof window !== 'undefined') window.location.reload() })
  const detail = error?.message?.trim() ?? ''

  return (
    <section
      className={fullScreen ? `${styles.root} ${styles.fullScreen}` : styles.root}
      role='alert'
      aria-live='assertive'
    >
      <EmptyData
        variant='surprised'
        height={220}
        width={220}
        title={title}
        description={description}
        showAction={reset !== undefined}
        primaryAction
        actionLabel='Reintentar'
        onClick={reset}
      />
      <div className={styles.actions}>
        <Button onClick={reload} type='button'>Recargar la página</Button>
      </div>
      {detail !== '' && (
        <details className={styles.detail}>
          <summary>Detalle técnico</summary>
          <code>{detail}</code>
        </details>
      )}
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
    return <AppErrorFallback error={error} reset={this.reset} fullScreen={this.props.fullScreen} />
  }
}
