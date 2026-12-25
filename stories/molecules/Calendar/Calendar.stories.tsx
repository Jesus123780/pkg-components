import type { Meta, StoryObj } from '@storybook/react'
import React, { useState } from 'react'

import { Calendar, type CalendarRange } from './index'

const meta: Meta<typeof Calendar> = {
  title: 'molecules/Calendar',
  component: Calendar,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Calendario de un día o de un rango. Flechas para moverse, Inicio/Fin para la semana, ' +
          'Re Pág/Av Pág para el mes y con Mayús para el año. `InputDate` y `ReportDateRangePicker` lo usan por dentro.'
      }
    }
  }
}

export default meta
type Story = StoryObj<typeof Calendar>

const SingleExample = (): React.ReactElement => {
  const [value, setValue] = useState(new Date(2026, 11, 18))
  return <div style={{ width: 340 }}><Calendar fixedHeight onChange={setValue} value={value} /></div>
}

const RangeExample = (): React.ReactElement => {
  const [value, setValue] = useState<CalendarRange>({ startDate: new Date(2026, 10, 24), endDate: new Date(2026, 11, 8) })
  return (
    <div style={{ width: 620, maxWidth: '100%' }}>
      <Calendar maxDate={new Date(2026, 11, 24)} mode='range' months={2} onChange={setValue} value={value} />
    </div>
  )
}

const BoundedExample = (): React.ReactElement => {
  const [value, setValue] = useState(new Date(2026, 11, 18))
  return (
    <div style={{ width: 340 }}>
      <Calendar maxDate={new Date(2026, 11, 20)} minDate={new Date(2026, 11, 10)} onChange={setValue} value={value} />
    </div>
  )
}

export const Single: Story = { render: () => <SingleExample /> }
export const Range: Story = { render: () => <RangeExample /> }
export const Bounded: Story = { render: () => <BoundedExample /> }
