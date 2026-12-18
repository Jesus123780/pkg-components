import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { StatusBadge } from './index'

const DESCRIPTION = `
Insignia con punto de color y texto para estados (de pedidos u otros flujos).

## Dos formas de uso
1. **Estado del backend** (recomendada): \`statusOrder\` con \`name\`, \`color\` (punto y texto) y \`backgroundColor\` (fondo). Usa los colores configurados por el comercio.
2. **Clave legacy**: \`status\` (\`approved\`, \`awaiting\`, \`rejected\` o cualquier otra) con \`DEFAULT_STATUS_META\`; \`statusMeta\` añade o sobrescribe claves. Una clave desconocida muestra el texto de la clave en gris.

## Props
- \`label\`: sobrescribe el texto en ambas formas.
- \`size\`: \`sm\` (20 px de alto), \`md\` (40 px, por defecto), \`lg\` (60 px).
- \`id\`: usado en \`data-testid="status-{id}"\`; si falta (y no hay \`statusOrder.idStatus\`) se genera uno y se llama a \`onInvalid('missing-id')\`.
- Sin \`status\` ni \`statusOrder\` muestra «Invalid» y llama a \`onInvalid('missing-status-and-statusOrder')\`.

## Accesibilidad
El punto es decorativo (\`aria-hidden\`); el estado se transmite con el texto. Comprueba el contraste de \`color\` sobre \`backgroundColor\` configurados. Para estados con tono semántico e ícono usa \`StatusTag\`.
`

const meta: Meta<typeof StatusBadge> = {
  title: 'atoms/StatusBadge',
  component: StatusBadge,
  tags: ['autodocs'],
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
  args: { id: '1', status: 'approved', size: 'md' },
  argTypes: {
    status: { control: 'text', description: 'Clave legacy (`approved`, `awaiting`, `rejected`…).' },
    statusOrder: { control: 'object', description: 'Estado del backend: `{ idStatus, name, color, backgroundColor }`.' },
    label: { control: 'text', description: 'Texto que sobrescribe el del estado.' },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'], table: { defaultValue: { summary: 'md' } } },
    statusMeta: { control: 'object', description: 'Metadatos legacy adicionales por clave.' },
    id: { control: 'text' },
    onInvalid: { action: 'onInvalid' }
  }
}
export default meta

type Story = StoryObj<typeof StatusBadge>

export const Default: Story = {}

export const LegacyPresets: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 16 }}>
      {['approved', 'awaiting', 'rejected'].map((status) => <StatusBadge key={status} {...args} id={status} status={status} />)}
    </div>
  )
}

export const AllSizes: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
      {(['sm', 'md', 'lg'] as const).map((size) => <StatusBadge key={size} {...args} id={size} size={size} />)}
    </div>
  )
}

/** Estado configurado en el backend con sus colores. */
export const FromBackend: Story = {
  args: {
    status: undefined,
    id: undefined,
    statusOrder: { idStatus: 'st-2', name: 'En preparación', color: '#9a5b00', backgroundColor: '#fff4e0' }
  }
}

/** Varios estados del flujo de pedidos. */
export const OrderFlow: Story = {
  args: { status: undefined, id: undefined, size: 'sm' },
  render: (args) => (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
      {[
        { idStatus: '1', name: 'Nuevo', color: '#1d4ed8', backgroundColor: '#e6efff' },
        { idStatus: '2', name: 'En preparación', color: '#9a5b00', backgroundColor: '#fff4e0' },
        { idStatus: '3', name: 'Listo', color: '#0b7a3e', backgroundColor: '#e6f6ec' },
        { idStatus: '4', name: 'Cancelado', color: '#b91c1c', backgroundColor: '#fdecec' }
      ].map((statusOrder) => <StatusBadge key={statusOrder.idStatus} {...args} statusOrder={statusOrder} />)}
    </div>
  )
}

/** `label` sobrescribe el texto. */
export const CustomLabel: Story = { args: { status: 'approved', label: 'Pago aprobado' } }

/** `statusMeta` añade claves propias. */
export const CustomMeta: Story = {
  args: { status: 'refunded', statusMeta: { refunded: { label: 'Devuelto', dotColor: '#7c3aed', labelColor: '#5b21b6' } } }
}

/** Clave desconocida: texto de la clave en gris. */
export const UnknownStatus: Story = { args: { id: '9', status: 'mystery' } }

/** Sin datos de estado: «Invalid» y `onInvalid`. */
export const Invalid: Story = { args: { status: undefined, statusOrder: null } }
