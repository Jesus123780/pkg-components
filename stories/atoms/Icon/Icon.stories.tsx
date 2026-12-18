import React, { useMemo, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { Icon, Icons } from './index'
import { getGlobalStyle } from '../../../helpers'

const DESCRIPTION = `
Ícono SVG del catálogo del sistema de diseño. Se elige por nombre (\`icon\`) entre las claves de \`Icons\` (ver la historia *Catalog* con buscador).

## Props
- \`icon\`: nombre del ícono. \`'none'\` no renderiza nada (útil para props opcionales). Un nombre desconocido muestra «No se encontró el ícono».
- \`size\`: tamaño en px (por defecto 24). \`width\`/\`height\` lo ajustan por eje cuando el ícono lo admite.
- \`color\`: usa tokens: \`getGlobalStyle('--color-icons-black')\`, \`--color-icons-gray\`, \`--color-icons-primary\`, \`--color-icons-white\`…
- \`style\`: estilos en línea (siempre incluye \`cursor: pointer\`; sobrescríbelo si el ícono no es interactivo).

## Accesibilidad
- El ícono es decorativo: no expone un nombre accesible fiable. Cuando es la única pista de una acción, ponlo dentro de un botón con \`aria-label\`; junto a texto, envuélvelo en un elemento con \`aria-hidden\`.
`

const ICON_NAMES = Object.keys(Icons)

const meta: Meta<typeof Icon> = {
  component: Icon,
  title: 'atoms/Icon',
  tags: ['autodocs'],
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
  args: { icon: 'MiniCheck', size: 24, color: getGlobalStyle('--color-icons-black') },
  argTypes: {
    icon: { control: 'select', options: ['none', ...ICON_NAMES], description: 'Nombre del ícono.' },
    size: { control: { type: 'range', min: 8, max: 96, step: 2 }, table: { defaultValue: { summary: '24' } } },
    color: { control: 'color', description: 'Color (preferir tokens `--color-icons-*`).' },
    width: { control: 'text' },
    height: { control: 'text' },
    style: { control: 'object' }
  }
}

export default meta

type Story = StoryObj<typeof Icon>

export const IconoMiniCheck: Story = {}

/** Tamaños habituales: 16 (tablas), 20 (menús), 24 (por defecto), 32/48 (estados vacíos). */
export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16 }}>
      {[16, 20, 24, 32, 48].map((size) => <Icon key={size} {...args} icon='IconShopping' size={size} />)}
    </div>
  )
}

/** Colores con tokens del sistema. */
export const TokenColors: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
      {['--color-icons-black', '--color-icons-gray', '--color-icons-primary', '--color-feedback-success-dark'].map((token) => (
        <div key={token} style={{ display: 'grid', justifyItems: 'center', gap: 6, fontSize: 11, width: 'auto' }}>
          <Icon {...args} icon='home' color={getGlobalStyle(token)} />
          {token}
        </div>
      ))}
      <div style={{ display: 'grid', justifyItems: 'center', gap: 6, fontSize: 11, width: 'auto', background: '#262626', color: '#fff', padding: 8, borderRadius: 6 }}>
        <Icon {...args} icon='home' color={getGlobalStyle('--color-icons-white')} />
        --color-icons-white
      </div>
    </div>
  )
}

/** `icon='none'` no renderiza nada. */
export const None: Story = { args: { icon: 'none' } }

/** Nombre desconocido: muestra un aviso para detectarlo en desarrollo. */
export const UnknownName: Story = { args: { icon: 'IconQueNoExiste' } }

/** Botón solo ícono accesible: el nombre lo da `aria-label` del botón. */
export const InsideIconButton: Story = {
  render: (args) => (
    <button type='button' aria-label='Eliminar producto' style={{ display: 'inline-flex', padding: 8, border: '1px solid #ddd', borderRadius: 8, background: '#fff' }}>
      <span aria-hidden='true' style={{ display: 'inline-flex' }}><Icon {...args} icon='IconDelete' size={20} /></span>
    </button>
  )
}

/** Junto a texto: el ícono es decorativo. */
export const WithText: Story = {
  render: (args) => (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
      <span aria-hidden='true' style={{ display: 'inline-flex' }}><Icon {...args} icon='time' size={16} style={{ cursor: 'default' }} /></span>
      Entrega en 30 min
    </span>
  )
}

/** Catálogo completo con buscador; clic copia el nombre. */
export const Catalog: Story = {
  parameters: { layout: 'padded' },
  render: function Render (args) {
    const [query, setQuery] = useState('')
    const [copied, setCopied] = useState('')
    const names = useMemo(() => ICON_NAMES.filter((name) => name.toLowerCase().includes(query.trim().toLowerCase())), [query])
    return (
      <div style={{ display: 'grid', gap: 12 }}>
        <input
          type='search'
          aria-label='Buscar ícono'
          placeholder={`Buscar entre ${ICON_NAMES.length} íconos`}
          value={query}
          onChange={(event) => { setQuery(event.target.value) }}
          style={{ padding: 8, maxWidth: 320 }}
        />
        <p role='status' style={{ margin: 0, fontSize: 12 }}>{copied !== '' ? `«${copied}» copiado` : `${names.length} resultados`}</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: 8 }}>
          {names.map((name) => (
            <button
              key={name}
              type='button'
              title={`Copiar ${name}`}
              onClick={() => { void navigator.clipboard?.writeText(name); setCopied(name) }}
              style={{ display: 'grid', justifyItems: 'center', gap: 6, padding: 10, border: '1px solid #eee', borderRadius: 8, background: '#fff', fontSize: 10, wordBreak: 'break-all' }}
            >
              <span aria-hidden='true' style={{ display: 'inline-flex' }}><Icon {...args} icon={name} size={24} /></span>
              {name}
            </button>
          ))}
        </div>
      </div>
    )
  }
}
