import type { Meta, StoryObj } from '@storybook/react'
import { useState } from 'react'

import { Text } from '../../atoms/Text'
import { TreeConnector } from './index'

const meta = {
  tags: ['autodocs'],
  title: 'molecules/TreeConnector',
  component: TreeConnector,
  args: { indentation: 24, gap: 8, lineRadius: 10, variant: 'rounded' },
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'Componente visual y agnóstico para conectar contenido jerárquico con ramificaciones redondeadas.' } }
  }
} satisfies Meta<typeof TreeConnector>

export default meta
type Story = StoryObj<typeof meta>

const ProductRow = ({ name, price, dark = false }: { name: string, price?: string, dark?: boolean }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, minWidth: 0 }}>
    <Text as='span' size='sm' breakWord color={dark ? 'white' : 'default'} style={{ flex: '1 1 auto', minWidth: 0 }}>{name}</Text>
    {price != null && <Text as='span' size='sm' font='medium' color={dark ? 'white' : 'default'} style={{ flex: '0 0 auto', whiteSpace: 'nowrap' }}>{price}</Text>}
  </div>
)

export const SingleChild: Story = {
  render: args => <TreeConnector {...args}><TreeConnector.Item><ProductRow name='Pan brioche' price='+ $ 2.000' /></TreeConnector.Item></TreeConnector>
}
export const MultipleChildren: Story = {
  render: args => <TreeConnector {...args}>
    <TreeConnector.Item><ProductRow name='Pan brioche' /></TreeConnector.Item>
    <TreeConnector.Item><ProductRow name='Carne Angus' price='+ $ 8.000' /></TreeConnector.Item>
    <TreeConnector.Item><ProductRow name='Tocineta' price='+ $ 3.000' /></TreeConnector.Item>
  </TreeConnector>
}

export const NestedProducts: Story = {
  render: args => <div style={{ maxWidth: 380 }}>
    <ProductRow name='Hamburguesa artesanal' price='$ 35.000' />
    <TreeConnector {...args}>
      <TreeConnector.Item><ProductRow name='Pan brioche' /></TreeConnector.Item>
      <TreeConnector.Item>
        <ProductRow name='Papas a la francesa' price='+ $ 5.000' />
        <TreeConnector {...args}>
          <TreeConnector.Item><ProductRow name='Queso fundido' price='+ $ 1.000' /></TreeConnector.Item>
          <TreeConnector.Item><ProductRow name='Salsa de ajo, preparada en casa y servida aparte' /></TreeConnector.Item>
        </TreeConnector>
      </TreeConnector.Item>
      <TreeConnector.Item><ProductRow name='Queso cheddar' price='+ $ 2.000' /></TreeConnector.Item>
    </TreeConnector>
  </div>
}

export const LastItemWithChildren: Story = {
  render: args => <div style={{ maxWidth: 380 }}>
    <ProductRow name='Producto raíz' price='$ 22.000' />
    <TreeConnector {...args}>
      <TreeConnector.Item><ProductRow name='Primer complemento' /></TreeConnector.Item>
      <TreeConnector.Item>
        <ProductRow name='Último complemento con subproductos' />
        <TreeConnector {...args} indentation={22}>
          <TreeConnector.Item><ProductRow name='Subproducto uno' /></TreeConnector.Item>
          <TreeConnector.Item><ProductRow name='Subproducto dos' /></TreeConnector.Item>
          <TreeConnector.Item><ProductRow name='Subproducto final' /></TreeConnector.Item>
        </TreeConnector>
      </TreeConnector.Item>
    </TreeConnector>
  </div>
}

export const LongNames: Story = {
  render: args => <div style={{ maxWidth: 340 }}>
    <ProductRow name='Hamburguesa artesanal de la casa' price='$ 35.000' />
    <TreeConnector {...args}>
      <TreeConnector.Item><ProductRow name='Pan brioche horneado diariamente' /></TreeConnector.Item>
      <TreeConnector.Item><ProductRow name='Salsa de ajo preparada en casa y servida aparte para conservar su textura' price='+ $ 1.500' /></TreeConnector.Item>
      <TreeConnector.Item><ProductRow name='Queso cheddar madurado' /></TreeConnector.Item>
    </TreeConnector>
  </div>
}

export const NarrowAside: Story = {
  render: args => <div style={{ boxSizing: 'border-box', width: 320, maxWidth: '100%', padding: 12, border: '1px solid var(--color-neutral-gray-silver, #d9dde3)', borderRadius: 8 }}>
    <ProductRow name='Combo familiar con nombre largo para probar el ajuste en un aside móvil' price='$ 42.500' />
    <TreeConnector {...args} indentation={18}>
      <TreeConnector.Item><ProductRow name='Bebida grande' price='+ $ 4.000' /></TreeConnector.Item>
      <TreeConnector.Item><ProductRow name='Papas con queso fundido' price='+ $ 6.000' /></TreeConnector.Item>
    </TreeConnector>
  </div>
}

export const InteractiveAndDynamic: Story = {
  render: args => {
    const [expanded, setExpanded] = useState(true)
    const [count, setCount] = useState(2)
    return <div style={{ maxWidth: 360 }}>
      <button type='button' aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>
        {expanded ? 'Ocultar complementos' : 'Mostrar complementos'}
      </button>
      <button type='button' onClick={() => setCount(value => value + 1)}>Agregar opcional</button>
      {expanded && <TreeConnector {...args}>
        <TreeConnector.Item><button type='button' onClick={() => setCount(value => value + 1)}>Ingrediente interactivo · {count}</button></TreeConnector.Item>
        {Array.from({ length: count }, (_, index) => <TreeConnector.Item key={index}><ProductRow name={`Opcional ${index + 1}`} price='+ $ 1.000' /></TreeConnector.Item>)}
      </TreeConnector>}
    </div>
  }
}

export const DarkSurface: Story = {
  render: args => <div data-theme='dark' style={{ maxWidth: 360, padding: 16, color: '#f7f7f7', background: '#242424' }}>
    <ProductRow name='Producto principal' price='$ 18.000' dark />
    <TreeConnector {...args}>
      <TreeConnector.Item><ProductRow name='Complemento' price='+ $ 2.000' dark /></TreeConnector.Item>
      <TreeConnector.Item><ProductRow name='Extra adicional' dark /></TreeConnector.Item>
    </TreeConnector>
  </div>
}

export const VariantComparison: Story = {
  render: args => <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12, maxWidth: 600 }}>
    {(['solid', 'dashed', 'dotted', 'rounded'] as const).map(variant => (
      <section key={variant} style={{ minWidth: 0, padding: 12, border: '1px solid var(--color-neutral-gray-silver, #d9dde3)', borderRadius: 8 }}>
        <Text as='p' size='xs' font='medium'>{variant[0].toUpperCase() + variant.slice(1)}</Text>
        <ProductRow name='Producto' />
        <TreeConnector {...args} variant={variant}>
          <TreeConnector.Item><ProductRow name='Complemento A' /></TreeConnector.Item>
          <TreeConnector.Item><ProductRow name='Complemento B' /></TreeConnector.Item>
          <TreeConnector.Item><ProductRow name='Complemento C' /></TreeConnector.Item>
        </TreeConnector>
      </section>
    ))}
  </div>
}
