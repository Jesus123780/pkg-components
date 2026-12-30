import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { ProcessStepper } from './index'
import type { ProcessStep } from './index'

const refundSteps: ProcessStep[] = [
  { id: 'select', label: 'Seleccionar productos', description: '2 productos · 3 unidades', status: 'done' },
  { id: 'review', label: 'Revisar importes', description: 'Confirma el total a devolver', status: 'current' },
  { id: 'approve', label: 'Aprobación', status: 'pending' },
  { id: 'settle', label: 'Reembolso', status: 'pending' }
]

const meta = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Explica el avance de un proceso. Cada paso incluye identificador, etiqueta y estado. Añade `reason` para explicar un bloqueo.\n\n' +
          'Compara los estados en curso, bloqueado y finalizado. Conecta `onSelect` para permitir navegación y usa `compactBelow` si el contenedor es estrecho.'
      }
    }
  },
  title: 'Molecules/ProcessStepper',
  component: ProcessStepper,
  args: { steps: refundSteps, ariaLabel: 'Progreso de la devolución' },
  decorators: [Story => <div style={{ maxWidth: 760, padding: 16, background: '#fff' }}><Story /></div>]
} satisfies Meta<typeof ProcessStepper>
export default meta

type Story = StoryObj<typeof meta>

export const InProgress: Story = {}
export const Blocked: Story = {
  args: {
    steps: [
      refundSteps[0],
      { ...refundSteps[1], status: 'done' },
      { id: 'approve', label: 'Aprobación', status: 'blocked', reason: 'Requiere un supervisor con permiso de devoluciones.' },
      refundSteps[3]
    ]
  }
}
export const BlockedWithoutReason: Story = { args: { steps: [refundSteps[0], { id: 'approve', label: 'Aprobación', status: 'blocked' }, refundSteps[3]] } }
export const Completed: Story = { args: { steps: refundSteps.map(step => ({ ...step, status: 'done' as const })) } }
export const NotStarted: Story = { args: { steps: refundSteps.map(step => ({ ...step, status: 'pending' as const })) } }
export const Navigable: Story = { args: { onSelect: (_id: string) => {} } }
/** One line per step: headers of dialogs and wizards with little height. */
export const CompactDensity: Story = { args: { density: 'compact', onSelect: (_id: string) => {} } }
export const ForcedCompact: Story = { args: { compactBelow: Number.POSITIVE_INFINITY } }

/** The default container query: horizontal from 560 px, compact summary below. */
export const ContainerWidths: Story = {
  render: args => (
    <div style={{ display: 'grid', gap: 24 }}>
      {[320, 480, 560, 760].map(width => (
        <section key={width} style={{ width, maxWidth: '100%', border: '1px dashed #bbb', padding: 12 }} aria-label={`Contenedor de ${width}px`}>
          <small style={{ display: 'block', marginBottom: 8 }}>{width}px</small>
          <ProcessStepper {...args} />
        </section>
      ))}
    </div>
  ),
  decorators: [Story => <div style={{ width: 900 }}><Story /></div>]
}
