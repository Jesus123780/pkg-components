import type { Meta, StoryObj } from '@storybook/react'

import { CollapsibleSection } from './index'

const meta = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Sección plegable con icono, título, subtítulo y un resumen que se ve solo al plegar. ' +
          'Úsala para agrupar datos secundarios u opcionales y reducir el desplazamiento. ' +
          '`actions` coloca controles (p. ej. un interruptor) fuera del botón del encabezado. `density="compact"` para columnas de formularios.'
      }
    }
  },
  title: 'molecules/CollapsibleSection',
  component: CollapsibleSection,
  decorators: [(Story) => <div style={{ maxWidth: 560 }}><Story /></div>],
  args: {
    title: 'Cliente',
    subtitle: 'Información de contacto y entrega',
    icon: 'IconUser',
    summary: 'John Doe',
    children: 'Teléfono, dirección y documento del cliente.'
  }
} satisfies Meta<typeof CollapsibleSection>
export default meta
type Story = StoryObj<typeof meta>

export const Collapsed: Story = {}

export const Open: Story = { args: { defaultOpen: true } }

export const Compact: Story = {
  args: { title: 'Códigos', subtitle: 'Se generan si quedan vacíos', icon: 'IconBarcode', summary: 'Automáticos', density: 'compact' }
}

export const WithActions: Story = {
  args: {
    title: 'Controlar inventario',
    subtitle: 'Se marca como agotado al llegar a 0.',
    summary: '12 unidades',
    density: 'compact',
    actions: <input type='checkbox' aria-label='Controlar inventario' defaultChecked />
  }
}
