import type { StoryObj } from '@storybook/react'
import { Maintenance } from './index'

export default {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Pantalla de mantenimiento con una cuenta regresiva en días, horas, minutos y segundos.\n\n' +
          'La fecha del ejemplo está fijada en la implementación y ya pasó. Los ceros corresponden a una cuenta terminada. La historia no consulta el estado del servicio.'
      }
    }
  },
  title: 'molecules/Maintenance',
  component: Maintenance
}

export const TemplateMaintenance: StoryObj<typeof Maintenance> = {}
