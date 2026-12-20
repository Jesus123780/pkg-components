import type { Meta, StoryObj } from '@storybook/react'
import React from 'react'

import { StatusTag, type StatusTone } from './index'

const DESCRIPTION = `
Indicador de estado estándar de toda la aplicación (productos, categorías, ventas, caja, empleados, pedidos). Cada dominio mapea sus estados a un **tono** una sola vez, junto al dominio, y los pinta con este componente.

## Tonos
| Tono | Uso típico |
|---|---|
| \`pending\` | Pendiente, por confirmar |
| \`progress\` | En preparación, en curso |
| \`submitted\` | Enviado, en camino |
| \`review\` | En revisión, requiere atención |
| \`success\` | Completado, activo, pagado |
| \`failed\` | Anulado, rechazado, error |
| \`expired\` | Archivado, vencido, inactivo |
| \`refunded\` | Devuelto |

## Props
- \`size\`: \`md\` (por defecto) o \`sm\` para tablas y tarjetas densas. \`hideIcon\` quita el ícono en espacios muy reducidos.
- \`color\` / \`backgroundColor\`: colores configurados por el comercio (p. ej. estados de pedido guardados). Solo se aceptan colores CSS simples (hex, rgb/hsl, \`var(--…)\`); cualquier otro valor se ignora para evitar inyección de estilos (\`safeStatusColor\`).
- \`className\`: ajustes de contexto (p. ej. una variante discreta).

## Accesibilidad
- El estado se comunica con texto; el ícono es decorativo y la forma varía por tono (no depende solo del color).
- Si \`label\` no es texto plano, pasa \`title\` con el texto equivalente.
`

const TONES: Array<{ tone: StatusTone, label: string }> = [
  { tone: 'pending', label: 'Pendiente' },
  { tone: 'progress', label: 'En preparación' },
  { tone: 'submitted', label: 'Enviado' },
  { tone: 'review', label: 'En revisión' },
  { tone: 'success', label: 'Completado' },
  { tone: 'failed', label: 'Anulado' },
  { tone: 'expired', label: 'Archivado' },
  { tone: 'refunded', label: 'Devuelto' }
]

const meta: Meta<typeof StatusTag> = {
  title: 'atoms/StatusTag',
  component: StatusTag,
  tags: ['autodocs'],
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
  args: { tone: 'success', label: 'Activa', size: 'md', hideIcon: false },
  argTypes: {
    tone: { control: 'select', options: TONES.map(({ tone }) => tone) },
    label: { control: 'text' },
    size: { control: 'inline-radio', options: ['sm', 'md'], table: { defaultValue: { summary: 'md' } } },
    hideIcon: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    title: { control: 'text', description: 'Texto accesible/tooltip si `label` no es texto plano.' },
    color: { control: 'color', description: 'Color de texto e ícono configurado (solo colores CSS simples).' },
    backgroundColor: { control: 'color', description: 'Fondo configurado (solo colores CSS simples).' },
    className: { control: 'text' }
  }
}

export default meta

type Story = StoryObj<typeof StatusTag>

export const Default: Story = {}

/** Un icono del catálogo puede indicar el significado específico del estado. */
export const RecepcionParcial: Story = {
  args: { icon: 'IconPartialReceipt', label: 'Parcial', tone: 'review' }
}

export const AllTones: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
      {TONES.map(({ tone, label }) => <StatusTag key={tone} {...args} tone={tone} label={label} />)}
    </div>
  )
}

/** `size='sm'` para tablas y tarjetas. */
export const Small: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {TONES.map(({ tone, label }) => <StatusTag key={tone} {...args} tone={tone} label={label} size='sm' />)}
    </div>
  )
}

export const WithoutIcon: Story = { args: { hideIcon: true, size: 'sm', label: 'Pagada' } }

/** Colores configurados por el comercio para un estado de pedido. */
export const ConfiguredColors: Story = { args: { tone: 'progress', label: 'En el horno', color: '#7c2d12', backgroundColor: '#ffedd5' } }

/** Valores no seguros se ignoran: se usa el color del tono. */
export const UnsafeColorIgnored: Story = {
  args: { tone: 'failed', label: 'Rechazado', color: 'red; background: url(x)', backgroundColor: 'expression(alert(1))' }
}

/** `label` con nodos y `title` equivalente. */
export const RichLabel: Story = {
  args: { tone: 'refunded', title: 'Devuelto: $ 9.000', label: <span>Devuelto · <strong>$ 9.000</strong></span> }
}

/** En una tabla de productos. */
export const InTable: Story = {
  render: () => (
    <table style={{ borderCollapse: 'collapse', fontSize: 13 }}>
      <thead><tr><th style={{ textAlign: 'left', padding: 6 }}>Producto</th><th style={{ textAlign: 'left', padding: 6 }}>Estado</th></tr></thead>
      <tbody>
        {[['Hamburguesa', 'success', 'Activo'], ['Malteada', 'expired', 'Inactivo'], ['Combo familiar', 'review', 'Sin stock']].map(([name, tone, label]) => (
          <tr key={name}><td style={{ padding: 6 }}>{name}</td><td style={{ padding: 6 }}><StatusTag tone={tone as StatusTone} label={label} size='sm' /></td></tr>
        ))}
      </tbody>
    </table>
  )
}
