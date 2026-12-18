import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { OrderProductDetail, OrderProductList } from './OrderProductDetail'
import { orderProductFixtures as fixtures } from './fixtures'

const noop = (): void => {}

const meta = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Describe una línea de pedido con su imagen, precio, cantidad y personalizaciones. Define la moneda en `currency`.\n\n' +
          'Compara los ejemplos sin imagen, con nombres largos y con descuentos. `onOpenProduct` y `onOpenExtra` permiten consultar el producto y sus complementos por separado.'
      }
    }
  },
  title: 'organisms/OrderProductDetail',
  component: OrderProductDetail,
  args: { product: fixtures.simple, currency: 'COP', onOpenProduct: noop, onOpenExtra: noop },
  decorators: [Story => <div style={{ maxWidth: 720, padding: 16, background: '#fff' }}><Story /></div>]
} satisfies Meta<typeof OrderProductDetail>
export default meta

type Story = StoryObj<typeof meta>

export const Simple: Story = {}
export const WithoutImage: Story = { args: { product: fixtures.withoutImage } }
export const LongName: Story = { args: { product: fixtures.longName } }
export const ManyCustomizations: Story = { args: { product: fixtures.customized } }
export const ExtrasAndChoices: Story = { args: { product: fixtures.withExtras } }
export const Discount: Story = { args: { product: fixtures.withDiscount } }
export const FixedGlobalDiscount: Story = { args: { product: fixtures.withFixedGlobalDiscount, defaultBreakdownOpen: true } }
export const PercentDiscount: Story = { args: { product: fixtures.withDiscount, defaultBreakdownOpen: true } }
export const IncludedTax: Story = { args: { product: fixtures.withIncludedTax, defaultBreakdownOpen: true } }
export const AddedTax: Story = { args: { product: fixtures.withAddedTax, defaultBreakdownOpen: true } }
export const MultipleTaxes: Story = { args: { product: fixtures.withMultipleTaxes, defaultBreakdownOpen: true } }
export const UnreconciledTotals: Story = { args: { product: fixtures.unreconciled, defaultBreakdownOpen: true } }
export const FullAudit: Story = { args: { product: fixtures.withExtras, variant: 'detailed', defaultBreakdownOpen: true } }
export const QuantityAboveOne: Story = { args: { product: fixtures.customized } }
export const RemovedFromCatalog: Story = { args: { product: fixtures.removedFromCatalog } }
export const Courtesy: Story = { args: { product: fixtures.courtesy, defaultBreakdownOpen: true } }
export const LargeAmounts: Story = { args: { product: fixtures.largeAmounts, defaultBreakdownOpen: true } }
export const UnverifiedBreakdown: Story = { args: { product: fixtures.unverified } }
export const IncompleteFinancialData: Story = { args: { product: fixtures.missingData } }
export const Compact: Story = { args: { product: fixtures.withExtras, variant: 'compact', defaultBreakdownOpen: true } }

export const MultipleProducts: Story = {
  render: args => <OrderProductList products={[fixtures.withExtras, fixtures.withDiscount, fixtures.withIncludedTax]} currency={args.currency} variant='default' onOpenProduct={noop} onOpenExtra={noop} />
}

/** The same line at the container widths the product must survive. */
export const ContainerWidths: Story = {
  render: args => (
    <div style={{ display: 'grid', gap: 24 }}>
      {[280, 320, 337, 360, 480, 768, 1024].map(width => (
        <section key={width} style={{ width, maxWidth: '100%', border: '1px dashed #bbb', padding: 12 }} aria-label={`Contenedor de ${width}px`}>
          <small style={{ display: 'block', marginBottom: 8 }}>{width}px</small>
          <OrderProductDetail product={fixtures.withAddedTax} defaultBreakdownOpen currency={args.currency} variant={width <= 360 ? 'compact' : width >= 768 ? 'detailed' : 'default'} onOpenProduct={noop} onOpenExtra={noop} />
        </section>
      ))}
    </div>
  ),
  decorators: [Story => <div style={{ width: 1100 }}><Story /></div>]
}

export const ExtrasAsTree: Story = { args: { product: fixtures.withExtras, extrasLayout: 'tree' } }
export const DisabledWithReason: Story = { args: { product: fixtures.withExtras, disabled: true, disabledReason: 'Sin unidades disponibles en este contexto.', actions: <small>Controles del contexto</small> } }
