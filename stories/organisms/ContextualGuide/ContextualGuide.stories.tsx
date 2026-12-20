import React, { useState } from 'react'
import { type Meta, type StoryObj } from '@storybook/react'
import { ContextualGuide, type ContextualGuideProps } from './index'
import { guideActions, guideInsights, guideJourneys, guideShortcuts, guideTips } from './fixtures'

const meta = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Ayuda contextual para una pantalla que forma parte de un proceso. Cerrada es una sola línea; abierta muestra los recorridos como etapas conectadas con «Estás aquí», tres explicaciones breves con «Ver más», qué hacer ahora y pantallas relacionadas.\n\n' +
          'El estado abierto es controlado (`expanded`, `onExpandedChange`): quien la usa guarda la preferencia. Quien la usa también filtra acciones y enlaces según permisos; una etapa sin `href` se muestra sin navegación. Usa `skipped` para alinear un recorrido más corto con el resto.'
      }
    }
  },
  title: 'organisms/ContextualGuide',
  component: ContextualGuide,
  args: {
    ariaLabel: 'Cómo funcionan las facturas de proveedor',
    summary: 'Aquí registras la factura del proveedor: lo que te cobra por la mercancía.',
    icon: 'IconSupplierBill',
    expanded: true,
    onExpandedChange: () => undefined,
    journeysTitle: 'Formas de registrar una compra',
    journeys: guideJourneys,
    currentStepId: 'invoices',
    insights: guideInsights,
    actions: guideActions,
    shortcuts: guideShortcuts,
    tips: guideTips
  }
} satisfies Meta<typeof ContextualGuide>

export default meta
type Story = StoryObj<typeof meta>

const Stateful = (args: ContextualGuideProps) => {
  const [expanded, setExpanded] = useState(args.expanded)
  return <ContextualGuide {...args} expanded={expanded} onExpandedChange={setExpanded} />
}

export const Abierta: Story = { render: args => <Stateful {...args} /> }
export const Cerrada: Story = { args: { expanded: false }, render: args => <Stateful {...args} /> }
export const Compacta: Story = { args: { compact: true, expanded: false }, render: args => <Stateful {...args} /> }
export const PantallaDeApoyo: Story = {
  args: { currentStepId: undefined, currentShortcutId: 'valuation', summary: 'Registra cuánto te costaron las unidades que ya tenías.' },
  render: args => <Stateful {...args} />
}
