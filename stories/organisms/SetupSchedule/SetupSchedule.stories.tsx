import type { Meta, StoryObj } from '@storybook/react'

import { SetupSchedule } from './index'
import { useArgs } from '@storybook/preview-api'
import type { SetupScheduleProps } from './type'

const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'].map((name, index) => ({
  name,
  day: String(index + 1),
  schHoSta: '08:00',
  schHoEnd: '18:00',
  schId: '',
  loading: false
}))

const meta: Meta<typeof SetupSchedule> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Configura los días de atención y sus franjas horarias. El padre mantiene los días seleccionados y los turnos de cada jornada.\n\n' +
          'Usa `handleSelectedDay` para los días y `onChangeSaveHour` para las horas. El padre calcula los totales y procesa la eliminación de franjas con `handleDeleteSchedule`.'
      }
    }
  },
  component: SetupSchedule,
  title: 'organisms/SetupSchedule'
}

export default meta
type Story = StoryObj<typeof SetupSchedule>

export const Primary: Story = {
  args: {
    days,
    selectedDays: [1, 2],
    dynamicDays: days,
    times: ['08:00', '12:00', '14:00', '18:00']
  },
  render: function Schedule (args) {
    const [, update] = useArgs<SetupScheduleProps>()
    const selected = args.selectedDays ?? []
    const toggle = (day: number) => update({
      selectedDays: selected.includes(day) ? selected.filter(id => id !== day) : [...selected, day]
    })
    return (
      <SetupSchedule
        {...args}
        handleSelectedDay={toggle}
        handleDeleteSchedule={day => toggle(Number(day))}
        onChangeSaveHour={({ day, time, name }) => update({
          dynamicDays: args.dynamicDays?.map(row => row.day === day ? { ...row, [name]: time } : row)
        })}
      />
    )
  }
}
