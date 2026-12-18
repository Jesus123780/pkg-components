import React, { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { ActiveLink } from './index'

const DESCRIPTION = `
Enlace de navegación con ícono para menús laterales (lo usa \`Aside\`). Envuelve \`next/link\`.

## Estados
- **Activo**: \`currentPath\` marca la ruta actual: ícono en color primario, \`aria-current="page"\` y se añade \`activeClassName\`.
- **Inactivo**: ícono gris.
- **Deshabilitado** (\`disabled\`): no navega, sale del orden de tabulación y expone \`aria-disabled\`.
- **Acción** (\`action\`): no navega; se comporta como botón (\`role="button"\`, Espacio lo activa) y llama a \`onClick\`. Útil para «Cerrar sesión» o abrir un panel desde el menú. Nunca se marca activo.

## Contenido
- \`mIcon\`: nombre del ícono (20 px). \`name\`: texto visible, se corta con «…» si no cabe.
- \`trailing\`: contenido tras el texto dentro del enlace (contadores, insignias). Si el texto accesible debe ser distinto del visible (p. ej. «Pedidos, 3 nuevos»), pásalo en \`ariaLabel\`.
- \`title\`: tooltip nativo, útil cuando el menú está colapsado y solo se ve el ícono.

## Estilos
- Sin \`className\`, el color se aplica en línea. Con \`className\`, el estilo lo controla el contenedor (como hace \`Aside\`).
`

const meta: Meta<typeof ActiveLink> = {
  title: 'atoms/ActiveLink',
  component: ActiveLink,
  tags: ['autodocs'],
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
  args: { href: '/dashboard', name: 'Inicio', mIcon: 'home', activeClassName: 'active', currentPath: false },
  argTypes: {
    href: { control: 'text', description: 'Ruta de destino.' },
    name: { control: 'text', description: 'Texto visible.' },
    mIcon: { control: 'text', description: 'Nombre del ícono del catálogo `Icon`.' },
    currentPath: { control: 'boolean', description: 'Es la ruta actual.', table: { defaultValue: { summary: 'false' } } },
    activeClassName: { control: 'text', description: 'Clase añadida cuando está activo.' },
    className: { control: 'text' },
    action: { control: 'boolean', description: 'Se comporta como botón y no navega.', table: { defaultValue: { summary: 'false' } } },
    disabled: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    title: { control: 'text', description: 'Tooltip nativo.' },
    ariaLabel: { control: 'text', description: 'Nombre accesible si difiere del texto visible.' },
    trailing: { control: false, description: 'Contenido tras el texto (contadores).' },
    onClick: { action: 'onClick', description: 'Solo se invoca con `action`.' }
  },
  // Sin `className` el enlace no trae layout: aquí se imita el de `Aside` (ícono y texto en fila).
  decorators: [(StoryFn) => (
    <nav aria-label='Menú principal' style={{ width: 220, fontSize: 14 }}>
      <style>{'nav[aria-label="Menú principal"] a { display: flex; align-items: center; gap: 4px; padding: 8px 10px; border-radius: 8px; text-decoration: none; min-width: 0 } nav[aria-label="Menú principal"] a[aria-current="page"] { background: #fdecee; font-weight: 600 } nav[aria-label="Menú principal"] a[aria-disabled="true"] { opacity: .5; cursor: not-allowed }'}</style>
      <StoryFn />
    </nav>
  )]
}
export default meta
type Story = StoryObj<typeof ActiveLink>

const counter = (value: number): React.ReactElement => (
  <span style={{ marginInlineStart: 'auto', minWidth: 20, padding: '0 6px', borderRadius: 999, background: '#ea1d2c', color: '#fff', fontSize: 11, lineHeight: '18px', textAlign: 'center' }}>
    {value}
  </span>
)

export const Active: Story = { args: { currentPath: true } }

export const Inactive: Story = { args: { currentPath: false, name: 'Productos', mIcon: 'IconShopping', href: '/products' } }

export const Disabled: Story = { args: { disabled: true, name: 'Reportes', mIcon: 'IconChart', href: '/reports', title: 'Disponible en el plan Pro' } }

/** `action`: ejecuta `onClick` sin navegar (p. ej. cerrar sesión). */
export const Action: Story = { args: { action: true, name: 'Cerrar sesión', mIcon: 'IconLogout', href: '#' } }

/** `trailing` con contador y `ariaLabel` que lo incluye. */
export const WithCounter: Story = {
  args: { name: 'Pedidos', mIcon: 'IconShopping', href: '/orders', trailing: counter(3), ariaLabel: 'Pedidos, 3 nuevos' }
}

/** Texto largo: se corta con «…»; `title` muestra el texto completo. */
export const LongName: Story = {
  args: { name: 'Configuración avanzada de impuestos y facturación', title: 'Configuración avanzada de impuestos y facturación', mIcon: 'IconConfig', href: '/settings/taxes' }
}

/** Menú completo: el enlace activo cambia al hacer clic (las rutas no navegan en Storybook). */
export const NavigationMenu: Story = {
  render: function Render (args) {
    const items = [
      { href: '/dashboard', name: 'Inicio', mIcon: 'home' },
      { href: '/orders', name: 'Pedidos', mIcon: 'IconShopping' },
      { href: '/clients', name: 'Clientes', mIcon: 'IconUser' },
      { href: '/settings', name: 'Configuración', mIcon: 'IconConfig' }
    ]
    const [current, setCurrent] = useState('/dashboard')
    return (
      <div style={{ display: 'grid', gap: 12 }} onClickCapture={(event) => {
        const link = (event.target as HTMLElement).closest('a')
        if (link !== null) { event.preventDefault(); setCurrent(link.getAttribute('href') ?? '') }
      }}>
        {items.map((item) => (
          <ActiveLink key={item.href} {...args} {...item} currentPath={current === item.href} />
        ))}
        <ActiveLink {...args} href='#' name='Cerrar sesión' mIcon='IconLogout' action currentPath={false} />
      </div>
    )
  }
}
