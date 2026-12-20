import React, { useEffect, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { BootLoader } from './index'

const DESCRIPTION = `
Indicador de carga **indeterminado** para el arranque del POS: barra fina con desplazamiento continuo (solo \`transform\`) y texto centrado con puntos opcionales.

- No representa porcentaje ni etapas: solo comunica «cargando».
- \`exiting\`: fundido de salida; la capa deja de capturar clics al instante y se oculta al terminar.
- \`inline\`: se dibuja dentro de su contenedor en lugar de cubrir la pantalla.
- \`prefers-reduced-motion\`: sin desplazamiento; la barra solo cambia de opacidad.
- Accesibilidad: \`role="status"\`, \`aria-busy\` mientras carga; los puntos son decorativos.
`

const meta: Meta<typeof BootLoader> = {
  title: 'atoms/BootLoader',
  component: BootLoader,
  tags: ['autodocs'],
  parameters: { docs: { description: { component: DESCRIPTION } } },
  args: { label: 'Iniciando', inline: true, exiting: false, showDots: true },
  argTypes: {
    label: { control: 'text' },
    inline: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    exiting: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    showDots: { control: 'boolean', table: { defaultValue: { summary: 'true' } } }
  },
  decorators: [(StoryFn) => (
    <div style={{ border: '1px solid #eee', borderRadius: 12, overflow: 'hidden' }}>
      <StoryFn />
    </div>
  )]
}

export default meta
type Story = StoryObj<typeof BootLoader>

export const Default: Story = {}

export const WithoutDots: Story = { args: { showDots: false } }

export const WithoutLabel: Story = { args: { label: '' } }

/** Simula el final de la carga: tras 2,5 s inicia la salida y muestra el contenido. */
export const ExitTransition: Story = {
  render: (args) => {
    const [exiting, setExiting] = useState(false)
    useEffect(() => {
      const timer = setTimeout(() => setExiting(true), 2500)
      return () => clearTimeout(timer)
    }, [])
    return (
      <div style={{ position: 'relative', minHeight: 160 }}>
        <div style={{ padding: 24 }}>Contenido de la aplicación</div>
        <div style={{ position: 'absolute', inset: 0 }}>
          <BootLoader {...args} exiting={exiting} />
        </div>
      </div>
    )
  }
}
