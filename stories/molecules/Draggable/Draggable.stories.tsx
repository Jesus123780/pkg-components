import React from 'react'
import { DraggableComponent } from './index'

export default {
  tags: ['autodocs'],
  parameters: {
    docs: {
      story: { inline: false, height: 440 },
      description: {
        component: 'Permite desplazar el contenido de `children`. Arrastra el elemento del ejemplo para comprobar su recorrido.\n\n' +
          'Limita el desplazamiento con `minX`, `maxX`, `minY` y `maxY`. Usa `moveX` y `moveY` para elegir los ejes disponibles.'
      }
    }
  },
  title: 'molecules/DraggableComponent',
  component: DraggableComponent
}

export const Default = () => {
  return (
    <DraggableComponent moveX moveY minX={180} minY={120} maxX={1} maxY={1}>
      <div data-testid='DraggableComponent-element' style={{ width: 120, padding: 16, backgroundColor: '#e2e8f0', cursor: 'move' }}>
        Arrástrame
      </div>
    </DraggableComponent>
  )
}
