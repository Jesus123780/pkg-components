import type { StoryObj } from '@storybook/react'
import { Skeleton } from './index'

export default {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Reserva espacio durante la carga. `numberObject` indica cuántos elementos se representan y `width` y `height` definen sus dimensiones.\n\n' +
          'Ajusta el radio y los márgenes al contenido definitivo para reducir los saltos de la página al terminar la consulta.'
      }
    }
  },
  title: 'molecules/Skeleton',
  component: Skeleton
}

export const TemplateSkeleton: StoryObj<typeof Skeleton> = { args: { numberObject: 4, height: 64, width: 240, margin: '8px' } }
