import React, { useEffect, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { ProgressBar } from './index'

const DESCRIPTION = `
Barra de progreso fina (5 px, color de cabecera) **posicionada en la parte superior de su contenedor** (\`position: absolute\`). Pensada para cargas de página o de secciones.

- \`progress\`: porcentaje 0–100; valores fuera de rango o no finitos se limitan (NaN = 0). El ancho se anima.
- \`hidden\`: la desvanece (opacidad) y la oculta a lectores de pantalla; úsalo al terminar para que la transición no corte.
- \`label\`: nombre accesible (\`role="progressbar"\` con \`aria-valuenow\`). Por defecto «Progreso».
- El contenedor debe tener \`position: relative\`.
`

const meta: Meta<typeof ProgressBar> = {
  title: 'atoms/ProgressBar',
  component: ProgressBar,
  tags: ['autodocs'],
  parameters: { docs: { description: { component: DESCRIPTION } } },
  args: { progress: 45, hidden: false, label: 'Cargando pedidos' },
  argTypes: {
    progress: { control: { type: 'range', min: -10, max: 110, step: 1 }, description: '0–100.' },
    hidden: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    label: { control: 'text', table: { defaultValue: { summary: 'Progreso' } } }
  },
  decorators: [(StoryFn) => (
    <div style={{ position: 'relative', height: 80, border: '1px solid #eee', borderRadius: 8, overflow: 'hidden', padding: '16px 12px', fontSize: 13 }}>
      <StoryFn />
      Contenido de la sección
    </div>
  )]
}

export default meta
type Story = StoryObj<typeof ProgressBar>

export const Default: Story = {}

export const Empty: Story = { args: { progress: 0 } }

export const Complete: Story = { args: { progress: 100 } }

/** Fuera de rango: se limita a 0–100. */
export const OutOfRange: Story = { args: { progress: 140 } }

/** Oculta tras terminar. */
export const Hidden: Story = { args: { progress: 100, hidden: true } }

/** Simulación de carga: avanza y se oculta al terminar. */
export const SimulatedLoading: Story = {
  render: function Render (args) {
    const [progress, setProgress] = useState(0)
    useEffect(() => {
      if (progress >= 100) return
      const timer = setTimeout(() => { setProgress((value) => Math.min(100, value + 10)) }, 300)
      return () => { clearTimeout(timer) }
    }, [progress])
    return (
      <>
        <ProgressBar {...args} progress={progress} hidden={progress >= 100} />
        <button type='button' onClick={() => { setProgress(0) }}>Reiniciar ({progress} %)</button>
      </>
    )
  }
}
