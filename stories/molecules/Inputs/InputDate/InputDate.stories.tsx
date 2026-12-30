import type { Meta, StoryObj } from '@storybook/react'
import React, { useState } from 'react'

import { NewSelect } from '../InputSelect.js/NewSelect'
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

/** Etiqueta dentro de la caja, junto a un selector con la misma altura: con fecha, sin fecha y deshabilitado. */
export const EtiquetaDentro: Story = {
  render: function Render () {
    const [date, setDate] = useState<Date | null>(new Date(2026, 11, 28, 12))
    const field = { floating: true, label: 'Fecha esperada', labelPlacement: 'inside', placeholder: 'Sin fecha', style: { width: '100%' } } as const
    return (
      <div style={{ display: 'grid', gap: 12, maxWidth: 395 }}>
        <NewSelect
          name='proveedor'
          onValueChange={() => undefined}
          options={[{ id: '1', name: 'Distribuidora' }]}
          optionName='name'
          style={{ '--ns-height': '56px' } as React.CSSProperties}
          title='Proveedor'
          value='1'
        />
        <InputDate {...field} date={date} id='dentro' onChange={setDate} onCleanValue={() => { setDate(null) }} showClearButton={date !== null} value={date} />
        <InputDate {...field} date={null} id='dentro-vacia' onChange={() => undefined} value={null} />
        <InputDate {...field} date={date} disabled id='dentro-deshabilitada' onChange={() => undefined} showClearButton value={date} />
      </div>
    )
  }
}
