import type { Meta, StoryObj } from '@storybook/react'
import React, { useState } from 'react'

import { SegmentedControl } from './index'

const meta: Meta<typeof SegmentedControl> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Elige un valor entre opciones relacionadas. Cada opción necesita un valor estable y una etiqueta.\n\n' +
          'Compara la barra segmentada y las fichas. Actualiza `value` desde `onChange` y proporciona `ariaLabel` o `ariaLabelledBy` para identificar el grupo.'
      }
    }
  },
  title: 'molecules/SegmentedControl',
  component: SegmentedControl
}
export default meta

type Story = StoryObj<typeof SegmentedControl>

const Demo = ({ variant }: { variant: 'segmented' | 'chips' | 'solid' }): React.ReactElement => {
  const [value, setValue] = useState<string | null>('JURIDICA')
  return (
    <SegmentedControl
      ariaLabel='Tipo de persona'
      onChange={setValue}
      options={[
        { value: 'JURIDICA', label: 'Jurídica', icon: 'IconStore' },
        { value: 'NATURAL', label: 'Natural', icon: 'IconUser' }
      ]}
      value={value}
      variant={variant}
    />
  )
}

export const Segmented: Story = { render: () => <Demo variant='segmented' /> }
export const Chips: Story = { render: () => <Demo variant='chips' /> }
export const Solid: Story = { render: () => <Demo variant='solid' /> }

/** Una sola fila para filtrar listas. En pantallas angostas se desplaza dentro de su contenedor. */
export const Underline: Story = {
  render: function OrderFilters () {
    const [value, setValue] = useState('Todas')
    return (
      <SegmentedControl
        ariaLabel='Estado de la orden'
        onChange={setValue}
        options={['Todas', 'Borradores', 'Aprobadas', 'Parciales', 'Recibidas', 'Cerradas', 'Canceladas']
          .map((label, index) => ({ value: label, label, count: [48, 2, 12, 4, 20, 10, 0][index] }))}
        value={value}
        variant='underline'
      />
    )
  }
}

/** Contadores por opción (p. ej. registros por estado con los filtros aplicados). */
export const WithCounts: Story = {
  render: () => {
    const [value, setValue] = useState<string | null>('ALL')
    return (
      <SegmentedControl
        ariaLabel='Estado de la recepción'
        onChange={setValue}
        options={[
          { value: 'ALL', label: 'Todas', count: 128 },
          { value: 'POSTED', label: 'Registradas', count: 121 },
          { value: 'REVERSED', label: 'Revertidas', count: 7 }
        ]}
        value={value}
        variant='chips'
      />
    )
  }
}
