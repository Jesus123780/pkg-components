import type { Meta, StoryObj } from '@storybook/react'
import React, { useRef, useState } from 'react'

import { DEFAULT_ZOOM, ScheduleHeader } from './ScheduleHeader'
import { ScheduleTimeGrid, type ScheduleTimeGridHandle } from './ScheduleTimeGrid'
import type { StoreSchedule } from './scheduleTime'

const WEEK: StoreSchedule[] = [
  { schId: 'mon', schDay: 1, schHoSta: '08:00', schHoEnd: '12:30', schState: 1 },
  { schId: 'tue', schDay: 2, schHoSta: '13:45:30', schHoEnd: '18:15:45', schState: 1 },
  { schId: 'wed', schDay: 3, schHoSta: '07:15', schHoEnd: '07:45', schState: 1 },
  { schId: 'thu', schDay: 4, schHoSta: '22:00', schHoEnd: '02:00', schState: 1 },
  { schId: 'fri', schDay: 5, schHoSta: '10:00', schHoEnd: '22:00', schState: 1 },
  { schId: 'sat', schDay: 6, schHoSta: '00:00', schHoEnd: '24:00', schState: 1 },
  { schId: 'sun', schDay: 0, schHoSta: '00:00', schHoEnd: '23:59', schState: 1 }
]

interface DemoProps { schedules: StoreSchedule[], openAll: boolean, readOnly: boolean }

/** Encabezado y cuadrícula juntos, como en la pantalla de horarios. */
const Demo = ({ schedules, openAll: initialOpenAll, readOnly }: DemoProps): React.ReactElement => {
  const gridRef = useRef<ScheduleTimeGridHandle>(null)
  const [hourHeight, setHourHeight] = useState(DEFAULT_ZOOM)
  const [stepMinutes, setStepMinutes] = useState(15)
  const [openAll, setOpenAll] = useState(initialOpenAll)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, padding: 16, ['--sc-viewport-h' as string]: '560px' }}>
      <ScheduleHeader
        onOpenAllChange={readOnly ? undefined : setOpenAll}
        openAll={openAll}
        schedules={schedules}
        timeZone='America/Bogota'
        toolbar={{ hourHeight, onHourHeightChange: setHourHeight, stepMinutes, onStepChange: setStepMinutes, onNow: () => gridRef.current?.scrollToNow('smooth') }}
      />
      <ScheduleTimeGrid
        hourHeight={hourHeight}
        onDraft={() => undefined}
        openAll={openAll}
        readOnly={readOnly}
        ref={gridRef}
        schedules={schedules}
        stepMinutes={stepMinutes}
        timeZone='America/Bogota'
      />
    </div>
  )
}

const meta: Meta<typeof Demo> = {
  title: 'organisms/ScheduleCalendar',
  component: Demo,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: 'Horarios de atención recurrentes por semana. El final es exclusivo: `00:00–23:59` dura 23 h 59 min y una jornada completa se guarda como `00:00–24:00`. ' +
          'Si el cierre es anterior a la apertura, el horario cruza la medianoche. Solo el reloj y el indicador de hora actual se actualizan cada segundo, desde un temporizador compartido. ' +
          'Con «Abierto 24/7» los horarios quedan guardados y en pausa.'
      }
    }
  },
  args: { schedules: WEEK, openAll: false, readOnly: false }
}
export default meta

type Story = StoryObj<typeof Demo>

/** Semana con franjas divididas, cortas, con segundos, nocturnas y de 24 horas. */
export const Semana: Story = {}

/** Atención continua: los horarios personalizados se muestran en pausa. */
export const AtencionContinua: Story = { args: { openAll: true } }

/** Sin permiso de edición: se puede consultar pero no crear ni mover. */
export const SoloLectura: Story = { args: { readOnly: true } }

/** Comercio sin horarios. */
export const SinHorarios: Story = { args: { schedules: [] } }
