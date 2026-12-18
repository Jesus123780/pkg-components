import type { StoryObj } from '@storybook/react'
import { useArgs } from '@storybook/preview-api'
import { HeaderSteps } from './index'

export default {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Presenta las secciones de un flujo mediante `steps`. El índice `active` identifica la sección visible.\n\n' +
          'Conecta `setActive` con la navegación. Mantén `overActive` separado de la selección para que pasar el cursor por un paso no cambie el contenido actual.'
      }
    }
  },
  title: 'molecules/HeaderSteps',
  component: HeaderSteps
}

export const Default: StoryObj<typeof HeaderSteps> = {
  args: {
    active: 0,
    steps: ['Detalles', 'Adicionales', 'Complementos', 'Disponibilidad']
  },
  render: function Sections (args) {
    const [, update] = useArgs()
    return <HeaderSteps {...args} setActive={active => update({ active })} handleOverActive={overActive => update({ overActive })} />
  }
}
