import { type Meta, type StoryObj } from '@storybook/react'
import { StepsComponent } from './index'

export default {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Muestra los títulos de una secuencia y señala la etapa actual con `current`.\n\n' +
          'Elige la orientación según el espacio disponible. Si el recorrido permite saltar entre etapas, activa `clickable` y procesa `onChange`.'
      }
    }
  },
  title: 'molecules/StepsComponent',
  component: StepsComponent
} as Meta<typeof StepsComponent>

type Story = StoryObj<typeof StepsComponent>

export const MainStepsComponent: Story = (args: any) => (
  <StepsComponent {...args} />
)

MainStepsComponent.args = {
  titles: [
    'First Step',
    'Second Step',
    'Third Step',
    'Fourth Step',
    'Fifth Step'
  ] as string[]
}
