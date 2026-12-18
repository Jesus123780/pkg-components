import React from 'react'
import { DraggableContainer } from './index'

export default {
  tags: ['autodocs'],
  parameters: {
    docs: {
      story: { inline: false, height: 440 },
      description: {
        component: 'Panel que se puede desplazar mediante un gesto. Coloca el contenido en `children` y conecta `isOpen` con la visibilidad de la vista.\n\n' +
          'Prueba el arrastre desde el borde del panel. Ajusta `halfScreen` y `dragRatio` al recorrido deseado y actualiza el estado del padre al recibir `onClose`.'
      }
    }
  },
  title: 'organisms/DraggableContainer',
  component: DraggableContainer
}

export function TemplateDraggableContainer () {
  const [open, setOpen] = React.useState(true)
  const modalRef = React.useRef<HTMLDivElement>(null)
  return (
    <>
      <button type='button' onClick={() => setOpen(true)}>Mostrar pedido</button>
      <DraggableContainer isOpen={open} modalRef={modalRef} onClose={() => setOpen(false)}>
        <p>Arrastra hacia abajo en una pantalla táctil para cerrar el pedido.</p>
        <button type='button' onClick={() => setOpen(false)}>Cerrar</button>
      </DraggableContainer>
    </>
  )
}
