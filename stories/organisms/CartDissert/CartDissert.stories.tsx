import type { StoryObj } from '@storybook/react'
import { Card } from './index'

export default {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Edita una opción dentro de una lista de extras. `card` contiene el identificador y el título de la opción. `listID` identifica el grupo.\n\n' +
          'Al iniciar la edición, actualiza `selectedItem` con la tarjeta elegida. Procesa los cambios en `editOneItem` y usa `removeOneItem` para retirar una opción.'
      }
    }
  },
  title: 'organisms/CartDissert',
  component: Card
}

export const TemplateCartDissert: StoryObj<typeof Card> = { args: { listID: 'salsas', card: { id: 'ajo', title: 'Salsa de ajo' } } }
