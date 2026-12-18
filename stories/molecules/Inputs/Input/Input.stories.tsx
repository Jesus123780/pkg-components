import type React from 'react'
import type { Meta } from '@storybook/react'
import { Input } from './index'

const meta: Meta = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Campo de formulario con opciones de presentación y validación. Usa `name` para identificar el dato y `autoComplete` para orientar al navegador.\n\n' +
          'Prueba el estado deshabilitado y el estado de error. Mantén visible una etiqueta que permita identificar el campo cuando ya contiene texto.'
      }
    }
  },
  title: 'molecules/Input',
  component: Input,
  argTypes: {
    autoComplete: { control: 'text' },
    border: { control: 'text' }
  }
}

export default meta

export const Default = {
  args: {
    autoComplete: 'off',
    border: '1px solid #ccc',
    placeholder: 'Enter text here',
    value: '',
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => console.log(e.target.value)
  }
}
