import React from 'react'
import { AlertBox } from './index'

export default {
  tags: ['autodocs'],
  parameters: {
    docs: {
      story: { inline: false, height: 440 },
      description: {
        component: 'Presenta una alerta temporal con el objeto `err`. Incluye un mensaje breve, un color y la duración en milisegundos.\n\n' +
          'Pulsa el aviso para cerrarlo antes de que desaparezca. Selecciona «Repetir aviso» para volver a mostrarlo.'
      }
    }
  },
  title: 'molecules/AlertBox',
  component: AlertBox
}

const error = {
  color: 'error',
  duration: 5000,
  message: 'No se pudo guardar el pedido. Vuelve a intentarlo.'
}

export const Default = () => {
  const [attempt, setAttempt] = React.useState(0)
  return (
    <>
      <button type='button' onClick={() => setAttempt(value => value + 1)}>Repetir aviso</button>
      <AlertBox key={attempt} err={error} />
    </>
  )
}
