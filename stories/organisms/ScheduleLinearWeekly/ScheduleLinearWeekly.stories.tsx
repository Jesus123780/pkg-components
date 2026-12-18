import type { StoryObj } from '@storybook/react'
import { ScheduleLinearWeekly } from './index'
import { mockData } from './mockData'

export default {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Muestra los períodos de atención en una línea semanal. Envía los turnos en `schedules` y comprueba la posición de la hora actual.\n\n' +
          'Contrasta un intervalo abierto con otro fuera del horario. Usa `handleClick` si seleccionar un tramo debe abrir su detalle.'
      }
    }
  },
  title: 'organisms/ScheduleLinearWeekly',
  component: ScheduleLinearWeekly,
  argTypes: {
    schedules: { control: 'object', description: 'Turnos distribuidos por día.' }
  }
}

export const TemplateScheduleLinearWeekly: StoryObj<typeof ScheduleLinearWeekly> = {
  args: { schedules: mockData }
}

export const Movil: StoryObj<typeof ScheduleLinearWeekly> = {
  name: 'Vista móvil',
  args: { schedules: mockData, isMobile: true }
}
