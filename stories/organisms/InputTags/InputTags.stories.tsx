import type { StoryObj } from '@storybook/react'
import { TagsInput } from './index'

export default {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Recoge varias entradas de texto en forma de etiquetas. Usa `defaultTags` para proporcionar datos iniciales y `onChange` para conservar los cambios.\n\n' +
          'Activa `emailValidation` cuando el campo represente destinatarios. Explica el formato en `placeholder` y usa `error` para mostrar un problema de entrada.'
      }
    }
  },
  title: 'organisms/TagsInput',
  component: TagsInput
}

export const TemplateTagsInput: StoryObj<typeof TagsInput> = { args: { label: 'Destinatarios', placeholder: 'Escribe un correo', emailValidation: true } }
