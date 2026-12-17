import '@testing-library/jest-dom'

import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { AppErrorFallback, ErrorBoundary } from './index'

const Bomb = ({ explode }: { explode: boolean }): React.ReactElement => {
  if (explode) throw new Error('Amount outside safe public numeric range')
  return <p>contenido</p>
}

describe('ErrorBoundary', () => {
  let consoleError: jest.SpyInstance
  beforeEach(() => { consoleError = jest.spyOn(console, 'error').mockImplementation(() => {}) })
  afterEach(() => { consoleError.mockRestore() })

  it('muestra los hijos cuando no hay error', () => {
    render(<ErrorBoundary><Bomb explode={false} /></ErrorBoundary>)
    expect(screen.getByText('contenido')).toBeInTheDocument()
  })

  it('captura el error de render, avisa y muestra la pantalla de recuperación', () => {
    const onError = jest.fn()
    render(<ErrorBoundary onError={onError}><Bomb explode /></ErrorBoundary>)
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'No pudimos mostrar esta pantalla' })).toBeInTheDocument()
    expect(screen.queryByText('Detalle técnico')).toBeNull()
    expect(screen.getByRole('alert')).not.toHaveTextContent('Amount outside safe public numeric range')
    expect(onError).toHaveBeenCalledTimes(1)
    expect(onError.mock.calls[0][0].message).toBe('Amount outside safe public numeric range')
  })

  it('«Reintentar» vuelve a renderizar la zona', () => {
    const Harness = (): React.ReactElement => {
      const [explode, setExplode] = React.useState(true)
      return (
        <>
          <button type='button' onClick={() => setExplode(false)}>arreglar</button>
          <ErrorBoundary><Bomb explode={explode} /></ErrorBoundary>
        </>
      )
    }
    render(<Harness />)
    fireEvent.click(screen.getByText('arreglar'))
    expect(screen.getByRole('alert')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(screen.getByText('contenido')).toBeInTheDocument()
  })

  it('se recupera sola cuando cambia una resetKey (p. ej. la ruta)', () => {
    const { rerender } = render(<ErrorBoundary resetKeys={['/a']}><Bomb explode /></ErrorBoundary>)
    expect(screen.getByRole('alert')).toBeInTheDocument()
    rerender(<ErrorBoundary resetKeys={['/b']}><Bomb explode={false} /></ErrorBoundary>)
    expect(screen.getByText('contenido')).toBeInTheDocument()
  })

  it('admite una vista alterna', () => {
    render(<ErrorBoundary fallback={({ error }) => <p>falló: {error.message}</p>}><Bomb explode /></ErrorBoundary>)
    expect(screen.getByText(/falló: Amount outside/)).toBeInTheDocument()
  })
})

describe('AppErrorFallback', () => {
  it('ofrece recargar y oculta «Reintentar» si no hay reset', () => {
    const onReload = jest.fn()
    render(<AppErrorFallback error={new Error('Información privada')} onReload={onReload} />)
    expect(screen.getByRole('alert')).not.toHaveTextContent('Información privada')
    expect(screen.queryByRole('button', { name: 'Reintentar' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Recargar la página' }))
    expect(onReload).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('Detalle técnico')).toBeNull()
  })
})
