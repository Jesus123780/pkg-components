import type { Meta, StoryObj } from '@storybook/react'
import { DateRange } from './index'

const meta: Meta<typeof DateRange> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Presenta los extremos de un período con las etiquetas «Desde» y «Hasta».\n\n' +
          'Envía `startDate` y `endDate` como cadenas en formato AAAA-MM-DD. Para representar un único día, usa la misma fecha en ambos extremos.'
      }
    }
  },
  title: 'molecules/DateRange',
  component: DateRange
}

export default meta
export const Default: StoryObj<typeof DateRange> = {
  args: { startDate: '2024-10-01', endDate: '2024-10-03' },
  argTypes: {
    startDate: { control: 'text', description: 'Primer día del período.' },
    endDate: { control: 'text', description: 'Último día del período.' }
  }
}
