import type { Meta, StoryObj } from '@storybook/react'
import React from 'react'
import { NoScript } from './index'

const meta: Meta<typeof NoScript> = {
  title: 'atoms/NoScript',
  component: NoScript,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
Renderiza su contenido dentro de \`<noscript>\`: solo es visible cuando el navegador tiene JavaScript desactivado. Con JavaScript activo (como en Storybook) **no se ve nada**: inspecciona el DOM para ver el marcado.

- El contenido se convierte a HTML estático (\`renderToStaticMarkup\`): no admite estado, efectos ni eventos.
- Usos: aviso «Activa JavaScript para usar el sistema» o píxeles de analítica sin JS.
`
      }
    }
  },
  args: { children: <div>Activa JavaScript para usar el punto de venta.</div> },
  argTypes: { children: { control: false, description: 'Contenido estático.' } }
}

export default meta

type Story = StoryObj<typeof NoScript>

/** Aviso de JavaScript desactivado (invisible con JS activo). */
export const Default: Story = {}

/** Mensaje con estilos en línea, como iría en el layout raíz. */
export const StyledWarning: Story = {
  args: {
    children: (
      <div style={{ padding: 16, background: '#fff4e5', border: '1px solid #f0b46c', borderRadius: 8, fontFamily: 'sans-serif' }}>
        <strong>JavaScript está desactivado.</strong> Actívalo en tu navegador para registrar ventas.
      </div>
    )
  }
}
