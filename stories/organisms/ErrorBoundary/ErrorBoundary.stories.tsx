import React from 'react'

import { AppErrorFallback, ErrorBoundary } from './index'

export default {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Aísla fallos de renderizado en sus descendientes. La pantalla predeterminada ofrece reintentar o recargar sin mostrar el mensaje técnico. Usa `onError` para registrar el error y la información de React.\n\n' +
          'Cambia una entrada de `resetKeys` para reintentar al navegar, o proporciona `fallback` para personalizar la recuperación. Las excepciones en eventos y tareas asíncronas se gestionan donde se producen.'
      }
    }
  },
  title: 'organisms/ErrorBoundary',
  component: ErrorBoundary,
  argTypes: {
    resetKeys: { control: 'object', description: 'Valores que permiten intentar la recuperación al cambiar.' },
    fullScreen: { control: 'boolean', description: 'Usa toda la altura disponible para el aviso.' },
    fallback: { control: false, description: 'Función que recibe el error y la acción reset.' },
    onError: { control: false, description: 'Recibe el error y el contexto de React para diagnóstico.' }
  }
}

function Order ({ fail }: { fail: boolean }) {
  if (fail) throw new Error('Fallo simulado del pedido')
  return <p>Pedido cargado correctamente.</p>
}

export function CapturesRenderError () {
  const [attempt, setAttempt] = React.useState(0)
  const [fail, setFail] = React.useState(true)
  return (
    <>
      <button type='button' onClick={() => {
        setFail(true)
        setAttempt(value => value + 1)
      }}>Simular fallo</button>
      <ErrorBoundary key={attempt} onError={() => setFail(false)}>
        <Order fail={fail} />
      </ErrorBoundary>
    </>
  )
}

export function Fallback () {
  const [recovered, setRecovered] = React.useState(false)
  return recovered
    ? <button type='button' onClick={() => setRecovered(false)}>Volver a mostrar el aviso</button>
    : <AppErrorFallback reset={() => setRecovered(true)} onReload={() => setRecovered(true)} />
}
