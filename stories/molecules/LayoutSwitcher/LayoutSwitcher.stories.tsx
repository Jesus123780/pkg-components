import { useArgs } from '@storybook/preview-api'
import { fn } from '@storybook/test'
import { type Meta, type StoryObj } from '@storybook/react'
import { LayoutSwitcher } from './index'

const meta: Meta<typeof LayoutSwitcher> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Permite alternar entre lista y columnas. El padre mantiene `layout` y responde a `setLayout`.\n\n' +
          'Compara los ejemplos que inician con etiquetas y en columnas. Si ocultas los textos, conserva una etiqueta accesible mediante `ariaLabel`.'
      }
    }
  },
  title: 'molecules/LayoutSwitcher',
  component: LayoutSwitcher,
  argTypes: {
    layout: { control: 'radio', options: ['list', 'columns'], description: 'Distribución seleccionada.' },
    showLabels: { control: 'boolean', description: 'Muestra el nombre de cada vista.' }
  },
  args: { layout: 'list', setLayout: fn(), ariaLabel: 'Vista de los pedidos' },
  render: function Example (args) {
    const [, update] = useArgs()
    return <LayoutSwitcher {...args} setLayout={layout => {
      update({ layout })
      args.setLayout(layout)
    }} />
  }
}

export default meta
type Story = StoryObj<typeof LayoutSwitcher>
export const Default: Story = { name: 'Lista' }
export const StartGrid: Story = { name: 'Con etiquetas', args: { showLabels: true } }
export const StartColumns: Story = { name: 'Columnas', args: { layout: 'columns' } }
