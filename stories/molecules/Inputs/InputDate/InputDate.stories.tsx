import type { Meta, StoryObj } from '@storybook/react'
import { useState } from 'react'

import { InputDate } from './index'

const meta: Meta<typeof InputDate> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Selecciona una fecha o un intervalo con `withRange`. Usa `minDate` y `maxDate` para acotar el calendario.\n\n' +
          'Prueba el límite inicial y el final. Activa `showClearButton` y conecta `onCleanValue` para sincronizar el borrado con el formulario.'
      }
    }
  },
  component: InputDate,
  title: 'molecules/InputDate',
  args: {
  }
}

export default meta

type Story = StoryObj<typeof InputDate>

export const InputDatePrimary: Story = {
  args: {
    label: 'Fecha de entrega',
    withRange: false
  }
}

/** Fecha individual hasta hoy, con borrado independiente y calendario flotante. */
export const FechaDeDocumento: Story = {
  render: function Render () {
    const [date, setDate] = useState<Date | null>(new Date())
    return (
      <div style={{ width: 300, paddingTop: 40 }}>
        <InputDate
          date={date}
          floating
          id='fecha-documento'
          label='Emisión'
          maxDate={new Date()}
          onChange={setDate}
          onCleanValue={() => { setDate(null) }}
          placeholder='Selecciona una fecha'
          showClearButton={date !== null}
          style={{ width: '100%' }}
          value={date}
        />
      </div>
    )
  }
}
