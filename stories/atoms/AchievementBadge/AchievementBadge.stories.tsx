import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { AchievementBadge, type AchievementBadgeState } from './index'

const DESCRIPTION = `
Medalla con cinta del programa de progresión (Rewards). Dibuja la forma, el glifo y el estado del logro en SVG.

## Estados
- **Encendida** (color del programa): \`EARNED\` y \`PENDING_VALIDATION\` (esta última con un pulso suave).
- **Atenuada**: \`AVAILABLE\`, \`IN_PROGRESS\` (con anillo de progreso si llega \`progress\` de 0 a 1), \`LOCKED\` (candado), \`DRAFT\` (reloj de arena, «próximamente»), \`REVOKED\` y \`EXPIRED\` (aspa).
- Un estado desconocido se muestra atenuado y se anuncia en minúsculas.

## Apariencia
- \`shape\`: \`circle\`, \`shield\`, \`hexagon\`, \`star\` (forma desconocida = círculo).
- \`icon\`: glifo del catálogo interno (ver historia *Glyphs*). Desconocido = estrella.
- \`color\`: color del programa; \`rarity\`: \`common\` (por defecto), \`epic\`, \`legendary\` añaden brillo.
- \`size\`: ancho en px (alto = 1,15 × ancho). En el front: 36 en listas y 96 en el detalle.

## Accesibilidad
- Por defecto es una imagen con nombre «Medalla {name}, {estado}».
- \`decorative\`: ocúltala a lectores de pantalla cuando el nombre ya está escrito al lado.
`

const STATES: AchievementBadgeState[] = ['EARNED', 'PENDING_VALIDATION', 'IN_PROGRESS', 'AVAILABLE', 'LOCKED', 'DRAFT', 'REVOKED', 'EXPIRED']
const ICONS = ['cart', 'footprints', 'bolt', 'trophy', 'crown', 'coins', 'boxes', 'barcode', 'cash', 'users', 'flame', 'calendar', 'hourglass', 'whatsapp', 'telescope', 'seedling', 'medal', 'gem', 'star']

const meta: Meta<typeof AchievementBadge> = {
  title: 'atoms/AchievementBadge',
  component: AchievementBadge,
  tags: ['autodocs'],
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
  args: { name: 'Primera venta', icon: 'cart', color: '#c2771c', shape: 'circle', state: 'EARNED', rarity: 'common', size: 88 },
  argTypes: {
    name: { description: 'Nombre del logro; forma parte del nombre accesible.' },
    icon: { control: 'select', options: ICONS, description: 'Glifo central.' },
    color: { control: 'color', description: 'Color del programa (visible solo encendida).' },
    shape: { control: 'inline-radio', options: ['circle', 'shield', 'hexagon', 'star'] },
    state: { control: 'select', options: STATES },
    rarity: { control: 'inline-radio', options: ['common', 'epic', 'legendary'], table: { defaultValue: { summary: 'common' } } },
    progress: { control: { type: 'range', min: 0, max: 1, step: 0.05 }, description: 'Anillo de progreso (0–1), solo con `IN_PROGRESS`.' },
    size: { control: { type: 'range', min: 24, max: 160, step: 4 }, table: { defaultValue: { summary: '88' } } },
    decorative: { control: 'boolean', description: 'Oculta la medalla a lectores de pantalla.', table: { defaultValue: { summary: 'false' } } }
  }
}
export default meta
type Story = StoryObj<typeof AchievementBadge>

const grid: React.CSSProperties = { display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'flex-end' }
const caption: React.CSSProperties = { display: 'grid', justifyItems: 'center', gap: 6, width: 'auto', fontSize: 12, color: '#555' }

export const Earned: Story = {}

/** `IN_PROGRESS` con anillo al 40 %. */
export const InProgress: Story = { args: { state: 'IN_PROGRESS', progress: 0.4, shape: 'shield', icon: 'bolt' } }

export const Locked: Story = { args: { state: 'LOCKED', shape: 'hexagon', icon: 'whatsapp' } }

/** Obtenida pero pendiente de validación: encendida con pulso. */
export const PendingValidation: Story = { args: { state: 'PENDING_VALIDATION', shape: 'star', icon: 'crown', rarity: 'legendary', color: '#d4a017' } }

export const Draft: Story = { args: { state: 'DRAFT', icon: 'telescope' } }

export const Revoked: Story = { args: { state: 'REVOKED', icon: 'coins' } }

export const Expired: Story = { args: { state: 'EXPIRED', icon: 'calendar' } }

/** Todos los estados con la misma medalla. */
export const AllStates: Story = {
  render: (args) => (
    <div style={grid}>
      {STATES.map((state) => (
        <div key={state} style={caption}>
          <AchievementBadge {...args} state={state} progress={state === 'IN_PROGRESS' ? 0.6 : undefined} size={72} />
          {state}
        </div>
      ))}
    </div>
  )
}

export const Shapes: Story = {
  render: (args) => (
    <div style={grid}>
      {(['circle', 'shield', 'hexagon', 'star'] as const).map((shape) => (
        <div key={shape} style={caption}><AchievementBadge {...args} shape={shape} />{shape}</div>
      ))}
    </div>
  )
}

export const Rarities: Story = {
  render: (args) => (
    <div style={grid}>
      {['common', 'epic', 'legendary'].map((rarity) => (
        <div key={rarity} style={caption}><AchievementBadge {...args} rarity={rarity} icon='gem' />{rarity}</div>
      ))}
    </div>
  )
}

/** Catálogo de glifos disponibles en `icon`. */
export const Glyphs: Story = {
  render: (args) => (
    <div style={{ ...grid, maxWidth: 640 }}>
      {ICONS.map((icon) => (
        <div key={icon} style={caption}><AchievementBadge {...args} icon={icon} size={56} />{icon}</div>
      ))}
    </div>
  )
}

/** Tamaños: 36 en listas y 96 en el detalle del front. */
export const Sizes: Story = {
  render: (args) => (
    <div style={grid}>
      {[36, 56, 96, 128].map((size) => <AchievementBadge key={size} {...args} size={size} />)}
    </div>
  )
}

/** En una lista con el nombre visible: `decorative` evita que se lea dos veces. */
export const DecorativeInList: Story = {
  render: (args) => (
    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 10, width: 260 }}>
      {[
        { name: 'Primera venta', icon: 'cart', state: 'EARNED' },
        { name: '100 clientes', icon: 'users', state: 'IN_PROGRESS', progress: 0.35 },
        { name: 'Racha de 30 días', icon: 'flame', state: 'LOCKED' }
      ].map((item) => (
        <li key={item.name} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14 }}>
          <AchievementBadge {...args} {...item} size={36} decorative />
          {item.name}
        </li>
      ))}
    </ul>
  )
}
