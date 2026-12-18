import type { Meta, StoryObj } from '@storybook/react'
import { InputHooks } from './InputHooks'

const meta: Meta<typeof InputHooks> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Campo para formularios que gestionan el valor y la validación desde el padre. Identifica el dato con `name` y explica su propósito en `title`.\n\n' +
          'Compara el estado normal, la ayuda y el error. Actualiza `value` cuando cambie el contenido y retira el mensaje al corregir el valor.'
      }
    }
  },
  component: InputHooks,
  title: 'molecules/InputHooks',
  args: {
  }
}

export default meta

type Story = StoryObj<typeof InputHooks>

export const InputHooksPrimary: Story = {
  args: {
    autoComplete: 'off',
    value: 'Café de la casa',
    title: 'Nombre del producto',
    error: false
  }
}

export const InputHooksError: Story = {
  args: {
    autoComplete: 'off',
    value: 'Café de la casa',
    title: 'Nombre del producto',
    error: true
  }
}

export const InputHooksInfo: Story = {
  args: {
    autoComplete: 'off',
    value: 'Café de la casa',
    title: 'Nombre del producto',
    error: false,
    info: 'Este nombre aparece en el catálogo.'
  }
}
