import React, { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { Overline } from './index'
import { getGlobalStyle } from '../../../helpers'

const DESCRIPTION = `
Capa fija a pantalla completa (\`position: fixed\`, 100 % × 100vh) que se coloca detrás de paneles laterales, modales y menús para **cerrarlos al hacer clic fuera**. La usan \`Side\`, \`HeaderOptions\`, \`ModalProduct\`, \`Map\` y \`AsideSales\`.

- \`show\`: la muestra (oculta por defecto, \`display: none\`).
- \`onClick\`: cierra el panel; con handler el cursor pasa a \`pointer\`.
- \`bgColor\`: color del velo (por defecto transparente). En el POS se usa \`--color-background-overline\`.
- \`zIndex\`: por defecto \`99\`; debe quedar **debajo** del panel que acompaña.
- \`style\`: estilos finales.

## Accesibilidad
El velo no es enfocable: el panel debe cerrarse también con **Escape** y con un botón visible; no dependas solo del clic fuera.

> Las historias se muestran en iframe propio porque la capa cubre toda la ventana.
`

const meta: Meta<typeof Overline> = {
  title: 'atoms/Overline',
  component: Overline,
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen', docs: { description: { component: DESCRIPTION }, story: { inline: false, iframeHeight: 260 } } },
  args: { show: true, bgColor: 'rgba(0, 0, 0, 0.4)', zIndex: '99' },
  argTypes: {
    show: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    bgColor: { control: 'color', table: { defaultValue: { summary: 'transparent' } } },
    zIndex: { control: 'text', table: { defaultValue: { summary: '99' } } },
    style: { control: 'object' },
    onClick: { action: 'onClick' }
  }
}

export default meta
type Story = StoryObj<typeof Overline>

const Page = (): React.ReactElement => (
  <div style={{ padding: 24, fontSize: 14 }}>
    <h3 style={{ margin: 0 }}>Caja</h3>
    <p>Contenido de fondo.</p>
  </div>
)

export const OverLine: Story = { render: (args) => <><Page /><Overline {...args} /></> }

/** Transparente: bloquea clics sin oscurecer (menús desplegables). */
export const Transparent: Story = { args: { bgColor: undefined }, render: (args) => <><Page /><Overline {...args} /></> }

/** Con el token del sistema. */
export const SystemToken: Story = {
  args: { bgColor: getGlobalStyle('--color-background-overline') },
  render: (args) => <><Page /><Overline {...args} /></>
}

/** Panel lateral: clic fuera o Escape lo cierran. */
export const WithSidePanel: Story = {
  args: { show: undefined },
  render: function Render (args) {
    const [open, setOpen] = useState(true)
    return (
      <div onKeyDown={(event) => { if (event.key === 'Escape') setOpen(false) }}>
        <div style={{ padding: 24 }}>
          <button type='button' onClick={() => { setOpen(true) }}>Abrir carrito</button>
        </div>
        <Overline {...args} show={open} zIndex='99' onClick={() => { setOpen(false) }} />
        {open && (
          <aside aria-label='Carrito' style={{ position: 'fixed', top: 0, right: 0, bottom: 0, width: 260, background: '#fff', zIndex: 100, padding: 16, boxShadow: '-4px 0 16px rgba(0,0,0,.15)' }}>
            <strong>Carrito</strong>
            <p style={{ fontSize: 13 }}>Haz clic fuera o pulsa Escape para cerrar.</p>
            <button type='button' autoFocus onClick={() => { setOpen(false) }}>Cerrar</button>
          </aside>
        )}
      </div>
    )
  }
}

/** `show={false}`: no se renderiza visualmente. */
export const Hidden: Story = { args: { show: false }, render: (args) => <><Page /><Overline {...args} /></> }
