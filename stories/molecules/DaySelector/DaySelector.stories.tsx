/* eslint-disable @typescript-eslint/explicit-function-return-type */
import React from 'react'
import { DaySelector } from './index'

export default {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Selecciona los días de atención y permite configurar la apertura y el cierre de cada jornada.\n\n' +
          'Cada número de `selectedDays` corresponde a un `day` de la lista. Actualiza `dayConfigs` al recibir `handleChange` con el día, el campo y la nueva hora.'
      }
    }
  },
  title: 'molecules/DaySelector',
  component: DaySelector
}

const days = [
  { day: 1, name: 'Lu' },
  { day: 2, name: 'Mar' },
  { day: 3, name: 'Mie' },
  { day: 4, name: 'Jue' },
  { day: 5, name: 'Vie' },
  { day: 6, name: 'Sab' },
  { day: 7, name: 'Dom' }
]

export const Default = () => {
  const [selectedDays, setSelectedDays] = React.useState([1])
  const [dayConfigs, setDayConfigs] = React.useState<Record<number, { startTime: string, endTime: string }>>({})
  return (
    <DaySelector
      days={days}
      timeSuggestions={['08:00', '12:00', '14:00', '18:00']}
      selectedDays={selectedDays}
      dayConfigs={dayConfigs}
      handleDaySelection={day => setSelectedDays(current => current.includes(day)
        ? current.filter(value => value !== day)
        : [...current, day])}
      handleChange={(day, field, value) => setDayConfigs(current => ({
        ...current,
        [day]: { ...(current[day] ?? { startTime: '', endTime: '' }), [field]: value }
      }))}
    />
  )
}
