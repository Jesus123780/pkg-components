import type { Meta, StoryObj } from '@storybook/react'
import React, { useState } from 'react'

import { SettingsPanel } from './index'
import type { SettingsSectionSchema, SettingsValue, SettingsValues } from './types'

const sections: SettingsSectionSchema[] = [
  {
    id: 'sales',
    title: 'Ventas',
    description: 'Reglas aplicadas al registrar una venta.',
    fields: [
      { key: 'taxRate', label: 'Impuesto por defecto', type: 'number', min: 0, max: 100, step: 0.5, suffix: '%' },
      { key: 'pricesIncludeTax', label: 'Precios incluyen impuesto', type: 'toggle' },
      { key: 'rounding', label: 'Redondeo', type: 'segmented', options: [{ label: 'Ninguno', value: 'none' }, { label: '50', value: '50' }, { label: '100', value: '100' }] }
    ]
  },
  {
    id: 'receipt',
    title: 'Recibo',
    fields: [
      { key: 'paperSize', label: 'Tamaño de papel', type: 'select', options: [{ label: '58 mm', value: '58' }, { label: '80 mm', value: '80' }] },
      { key: 'footer', label: 'Pie de ticket', type: 'textarea', maxLength: 200 }
    ]
  }
]

const meta: Meta<typeof SettingsPanel> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Construye un formulario de configuración a partir de `sections` y `values`. Usa la misma clave para la definición del campo y el valor que recibe.\n\n' +
          'Compara los campos editables con **Read Only**. Procesa `onChange` para actualizar valores y `onReset` para restaurar una preferencia personalizada.'
      }
    }
  },
  component: SettingsPanel,
  title: 'organisms/SettingsPanel'
}

export default meta
type Story = StoryObj<typeof SettingsPanel>

const Interactive = (args: React.ComponentProps<typeof SettingsPanel>) => {
  const [values, setValues] = useState<SettingsValues>(args.values)
  return (
    <SettingsPanel
      {...args}
      onChange={(key: string, value: SettingsValue) => setValues((prev) => ({ ...prev, [key]: value }))}
      values={values}
    />
  )
}

export const Primary: Story = {
  render: (args) => <Interactive {...args} />,
  args: {
    title: 'Configuración general',
    description: 'Ajustes del comercio.',
    badge: 'Solo propietario',
    sections,
    values: { taxRate: 19, pricesIncludeTax: true, rounding: 'none', paperSize: '80', footer: '¡Gracias por tu compra!' }
  }
}

export const ReadOnly: Story = {
  args: {
    ...Primary.args,
    readOnly: true,
    readOnlyMessage: 'Solo el propietario puede modificar estos ajustes.'
  } as React.ComponentProps<typeof SettingsPanel>
}
