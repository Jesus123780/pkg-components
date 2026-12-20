import type { Meta, StoryObj } from '@storybook/react'
import React, { useState } from 'react'
import { SelectableProductCard } from './index'

const meta = {
  title: 'Molecules/SelectableProductCard',
  component: SelectableProductCard,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `
Tarjeta para elegir varios productos de un catálogo (p. ej. los que se compran a un proveedor).

- Toda la tarjeta es un checkbox accesible (\`role='checkbox'\`, Espacio/Enter).
- Seleccionada: borde y fondo de marca **y** check relleno (no depende solo del color).
- \`disabled\` (aria-disabled: sigue en el orden de Tab) + \`status\` explica por qué no se puede elegir («Ya agregado», «Límite alcanzado»).
- Sin imagen o con error de carga: icono de producto.
- Sin precio ni cantidades: no es una tarjeta de venta.
        `
      }
    }
  },
  tags: ['autodocs'],
  args: {
    name: 'Leche entera deslactosada 1 L',
    selected: false,
    details: [
      { icon: 'IconCategorie', label: 'Lácteos' },
      { icon: 'IconTag', label: 'SKU LEC-001' },
      { icon: 'IconBarcode', label: '7702001001234' }
    ]
  }
} satisfies Meta<typeof SelectableProductCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Selected: Story = { args: { selected: true } }

export const AlreadyAdded: Story = {
  args: { disabled: true, status: { label: 'Ya agregado', tone: 'success' } }
}

export const LongNameWithoutImage: Story = {
  args: {
    name: 'Galletas de avena con chips de chocolate oscuro y almendras tostadas, paquete familiar x 24 unidades',
    details: [{ icon: 'IconCategorie', label: 'Panadería y galletería artesanal' }]
  }
}

export const Highlighted: Story = { args: { highlight: 'lec' } }

export const Grid: Story = {
  render: () => {
    const names = ['Arroz blanco 500 g', 'Aceite de girasol 1 L', 'Azúcar refinada 1 kg', 'Café molido 250 g']
    const [picked, setPicked] = useState<Set<string>>(new Set(['Aceite de girasol 1 L']))
    return (
      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))' }}>
        {names.map(name => (
          <SelectableProductCard
            details={[{ icon: 'IconCategorie', label: 'Despensa' }]}
            key={name}
            name={name}
            onToggle={() => setPicked(current => {
              const next = new Set(current)
              if (next.has(name)) next.delete(name)
              else next.add(name)
              return next
            })}
            selected={picked.has(name)}
          />
        ))}
        <SelectableProductCard disabled name='Sal refinada 1 kg' selected={false} status={{ label: 'Ya agregado' }} />
      </div>
    )
  }
}
