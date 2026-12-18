import type { StoryObj } from '@storybook/react'
import { HomeMain } from './index.jsx'

export default {
  tags: ['autodocs'],
  parameters: {
    docs: {
      story: { inline: false, height: 440 },
      description: {
        component: 'Composición de bienvenida para comercios. Reúne la cabecera, la presentación, los pasos de registro y las preguntas frecuentes.\n\n' +
          'Abre y cierra una pregunta para revisar cómo cambia la altura de la sección. Los textos de la historia son datos de demostración.'
      }
    }
  },
  title: 'organisms/Home',
  component: HomeMain
}

export const TemplateHomeMain: StoryObj<typeof HomeMain> = {}
