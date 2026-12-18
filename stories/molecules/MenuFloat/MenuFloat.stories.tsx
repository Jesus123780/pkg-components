import type { StoryObj } from '@storybook/react'
import { FloatMenu } from './index'

export default {
  tags: ['autodocs'],
  parameters: {
    docs: {
      story: { inline: false, height: 440 },
      description: {
        component: 'Demostración de un menú flotante asociado a la posición del puntero.\n\n' +
          'Mueve el cursor y haz clic en distintos puntos del lienzo. Revisa el comportamiento cerca de los bordes, especialmente en ventanas pequeñas.'
      }
    }
  },
  title: 'molecules/FloatMenu',
  component: FloatMenu
}

export const TemplateFloatMenu: StoryObj<typeof FloatMenu> = {}
