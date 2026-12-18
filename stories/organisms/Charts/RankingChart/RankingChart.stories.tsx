import type { Meta, StoryObj } from '@storybook/react'
import { TREND_COLORS } from '../TrendChart/TrendChart'
import { RankingChart } from './RankingChart'

/** Demo figures live only in stories and tests. */
const meta: Meta<typeof RankingChart> = {
  tags: ['autodocs'],
  title: 'organisms/Charts/RankingChart',
  component: RankingChart,
  parameters: {
    docs: {
      description: {
        component: 'Ordena visualmente categorías para comparar su magnitud. Describe la métrica y el período en `ariaLabel`.\n\n' +
          'Compara productos destacados y medios de pago con participación. Revisa **Missing And Negative** y **Empty** antes de integrar respuestas parciales.'
      }
    },
    layout: 'padded'
  },
  decorators: [(Story) => <div style={{ maxWidth: 480 }}><Story /></div>]
}
export default meta

type Story = StoryObj<typeof RankingChart>

export const TopProducts: Story = {
  args: {
    ariaLabel: 'Productos más vendidos',
    color: TREND_COLORS.green,
    items: [
      { label: 'Hamburguesa doble', value: 16, detail: '16 unidades' },
      { label: 'Limonada de coco', value: 13, detail: '13 unidades' },
      { label: 'Frijolada', value: 7, detail: '7 unidades' },
      { label: 'Ponqué de vainilla con un nombre bastante largo que ocupa dos líneas', value: 5, detail: '5 unidades' }
    ]
  }
}

export const PaymentMethodsWithShare: Story = {
  args: {
    color: TREND_COLORS.blue,
    showShare: true,
    formatValue: (value) => `$ ${value.toLocaleString('es-CO')}`,
    items: [{ label: 'Efectivo', value: 1401800 }, { label: 'Transferencia', value: 210111 }]
  }
}

export const MissingAndNegative: Story = {
  args: {
    color: TREND_COLORS.red,
    items: [{ label: 'Ajuste positivo', value: 40 }, { label: 'Ajuste negativo', value: -25 }, { label: 'Sin dato', value: null }]
  }
}

export const Empty: Story = { args: { items: [], emptyMessage: 'Sin productos registrados.' } }
