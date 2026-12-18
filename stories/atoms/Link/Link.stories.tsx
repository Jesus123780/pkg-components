import type { Meta, StoryObj } from '@storybook/react'
import React from 'react'
import { CustomLink } from '.'

const meta: Meta<typeof CustomLink> = {
  component: CustomLink,
  title: 'atoms/CustomLink',
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: `
Envoltorio mínimo de \`next/link\` para navegación interna sin recargar la página.

- \`href\`: ruta interna (por defecto \`/\`). Para enlaces externos usa \`<a>\` con \`target="_blank"\` y \`rel="noopener noreferrer"\`.
- \`children\`: texto o nodos; el texto debe describir el destino («Ver pedido T-101», no «clic aquí»).
- No aplica estilos propios: hereda los del contexto. Para menús con ícono y estado activo usa \`ActiveLink\`.
`
      }
    }
  },
  args: { children: 'Ver todos los pedidos', href: '/orders' },
  argTypes: {
    children: { control: 'text', description: 'Contenido del enlace.' },
    href: { control: 'text', description: 'Ruta interna.', table: { defaultValue: { summary: '/' } } }
  }
}

export default meta

type Story = StoryObj<typeof CustomLink>

export const Default: Story = {}

/** Sin `href`: navega a la raíz. */
export const DefaultHref: Story = { args: { href: undefined, children: 'Ir al inicio' } }

/** Dentro de un párrafo. */
export const InlineInText: Story = {
  render: (args) => (
    <p style={{ fontSize: 14, maxWidth: 360 }}>
      Tienes 3 pedidos sin confirmar. <CustomLink {...args} href='/orders?status=pending'>Revisar pedidos pendientes</CustomLink>.
    </p>
  )
}

/** Con contenido enriquecido. */
export const RichContent: Story = {
  args: {
    href: '/products/123',
    children: <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><strong>Hamburguesa clásica</strong><span aria-hidden='true'>→</span></span>
  }
}
