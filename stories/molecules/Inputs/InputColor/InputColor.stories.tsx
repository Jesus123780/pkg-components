import type { Meta, StoryObj } from '@storybook/react'
import { InputColor } from './index'
export * from './index'

const meta: Meta<typeof InputColor> = {
  tags: ['autodocs'],
  component: InputColor,
  title: 'molecules/InputColor',
  parameters: {
    docs: {
      description: {
        component: 'Permite consultar y elegir un color. `label` indica qué parte de la interfaz se está modificando.\n\n' +
          'Compara **Without Label** y **With On Change**. Conserva la selección del usuario en el estado del formulario y pásala de vuelta en `value`.'
      }
    },
    layout: 'centered'
  }
}

export default meta

export const Default: StoryObj<typeof InputColor> = {
  args: {
    label: 'Select Color',
    value: '#ff0000'
  }
}

export const WithoutLabel: StoryObj<typeof InputColor> = {
  args: {
    value: '#00ff00'
  }
}

export const WithOnChange: StoryObj<typeof InputColor> = {
  args: {
    label: 'Pick a Color',
    onChange: (hex: string) => alert(`Selected color: ${hex}`)
  }
}
