import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { Loading, SpinnerColor, SpinnerColorJust } from './index'

const DESCRIPTION = `
Indicadores de carga **a pantalla completa** (\`position: fixed\`, \`z-index\` máximo). Bloquean toda la interfaz mientras se muestran.

- \`Loading\`: tres puntos que alternan el color de marca sobre un velo semitransparente. \`bgColor\` cambia el velo (por defecto \`#7777774e\`; \`transparent\` para no oscurecer).
- \`SpinnerColor\` (65 px) y \`SpinnerColorJust\` (50 px): spinner circular, también a pantalla completa y sin velo. Sus estilos (\`.spinner\`, \`.path\`) viven en \`style.css\`, que debe estar cargado globalmente.

## Cuándo usarlo
- Solo para operaciones que impiden cualquier interacción (cambio de tienda, sincronización inicial).
- Para botones usa \`LoadingButton\` / \`Button loading\`; para secciones, esqueletos o \`LoadingButton\` en línea.

## Accesibilidad
- \`Loading\` usa \`role="loading"\`, que no es un rol ARIA válido: los lectores de pantalla no anuncian la carga. Acompáñalo de un texto en una región \`aria-live\` (ver *WithLiveAnnouncement*).
- Las animaciones no respetan \`prefers-reduced-motion\`.

> Las historias se muestran en iframe propio porque el componente cubre toda la ventana.
`

const meta: Meta<typeof Loading> = {
  title: 'atoms/Loading',
  component: Loading,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: { description: { component: DESCRIPTION }, story: { inline: false, iframeHeight: 240 } }
  },
  args: { bgColor: '#7777774e' },
  argTypes: {
    bgColor: { control: 'color', description: 'Color del velo.', table: { defaultValue: { summary: '#7777774e' } } }
  }
}

export default meta

type Story = StoryObj<typeof Loading>

const Background = (): React.ReactElement => (
  <div style={{ padding: 24, fontSize: 14 }}>
    <h3 style={{ margin: 0 }}>Pedidos de hoy</h3>
    <p>Contenido de la pantalla que queda bloqueado mientras carga.</p>
  </div>
)

export const Default: Story = {
  render: (args) => <><Background /><Loading {...args} /></>
}

/** Velo transparente: no oscurece el contenido. */
export const TransparentBackground: Story = {
  args: { bgColor: 'transparent' },
  render: (args) => <><Background /><Loading {...args} /></>
}

/** Velo oscuro para destacar la espera. */
export const DarkOverlay: Story = {
  args: { bgColor: 'rgba(0, 0, 0, 0.6)' },
  render: (args) => <><Background /><Loading {...args} /></>
}

/** Anuncio accesible acompañando al indicador. */
export const WithLiveAnnouncement: Story = {
  render: (args) => (
    <>
      <Background />
      <p role='status' style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Cargando pedidos…</p>
      <Loading {...args} />
    </>
  )
}

/** Spinner de 65 px. */
export const Spinner: Story = { render: () => <><Background /><SpinnerColor /></> }

/** Spinner de 50 px. */
export const SpinnerSmall: Story = { render: () => <><Background /><SpinnerColorJust /></> }
