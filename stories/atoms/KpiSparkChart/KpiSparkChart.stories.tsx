import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { KpiSparkChart } from './index'

const DESCRIPTION = `
Mini gráfica de área (sparkline) para tarjetas KPI, construida sobre \`lightweight-charts\`. Sin ejes, cuadrícula ni interacción: solo muestra la forma de la tendencia.

- \`data\`: serie numérica en orden cronológico. Los valores no finitos se descartan; con **menos de dos puntos** no dibuja nada (reserva el espacio) para no sugerir una línea plana engañosa.
- El ancho sigue al contenedor (\`ResizeObserver\`); \`height\` fija el alto (40 px).
- Colores: \`lineColor\`, \`topColor\` y \`bottomColor\` (degradado del área). Por defecto verde; usa rojo cuando la métrica empeora.
- Accesibilidad: imagen con nombre \`ariaLabel\` («Tendencia»). Describe el dato («Ventas de los últimos 7 días, al alza») y muestra la cifra en texto junto a la gráfica.
- Para series con fechas, ejes o varias series usa \`TrendChart\` / \`MetricTrendCard\`.
`

const RED = { lineColor: 'rgba(234, 29, 44, 1)', topColor: 'rgba(234, 29, 44, 0.2)', bottomColor: 'rgba(234, 29, 44, 0)' }

const meta: Meta<typeof KpiSparkChart> = {
  title: 'atoms/KpiSparkChart',
  component: KpiSparkChart,
  tags: ['autodocs'],
  parameters: { docs: { description: { component: DESCRIPTION } } },
  args: { data: [120, 135, 128, 150, 162, 158, 181], height: 40, ariaLabel: 'Ventas de los últimos 7 días, al alza' },
  argTypes: {
    data: { control: 'object', description: 'Serie numérica cronológica.' },
    height: { control: { type: 'range', min: 20, max: 120, step: 4 }, table: { defaultValue: { summary: '40' } } },
    lineColor: { control: 'color', table: { defaultValue: { summary: 'rgba(80, 167, 115, 1)' } } },
    topColor: { control: 'color', table: { defaultValue: { summary: 'rgba(80, 167, 115, 0.25)' } } },
    bottomColor: { control: 'color', table: { defaultValue: { summary: 'rgba(80, 167, 115, 0)' } } },
    ariaLabel: { control: 'text', table: { defaultValue: { summary: 'Tendencia' } } }
  },
  decorators: [(StoryFn, context) => (
    <div style={{ maxWidth: context.parameters.demoWidth ?? 160 }}><StoryFn /></div>
  )]
}

export default meta
type Story = StoryObj<typeof KpiSparkChart>

export const Upward: Story = {}

/** Métrica que empeora: rojo. */
export const Downward: Story = { args: { data: [181, 170, 166, 150, 141, 138, 120], ariaLabel: 'Ticket promedio, a la baja', ...RED } }

export const Volatile: Story = { args: { data: [40, 90, 35, 110, 50, 95, 60, 120, 45], ariaLabel: 'Pedidos por hora' } }

export const Tall: Story = { args: { height: 80 } }

/** Menos de dos puntos: reserva el espacio sin dibujar. */
export const NotEnoughData: Story = {
  args: { data: [150] },
  decorators: [(StoryFn) => <div style={{ width: 160, outline: '1px dashed #ccc' }}><StoryFn /></div>]
}

/** Valores no finitos (`NaN`, `Infinity`) se descartan. */
export const WithInvalidValues: Story = {
  render: args => <KpiSparkChart {...args} data={[100, Number.NaN, 120, Number.POSITIVE_INFINITY, 140, 150]} />
}

/** Uso típico dentro de una tarjeta KPI. */
export const InKpiCard: Story = {
  name: 'Tarjetas de indicadores',
  parameters: { demoWidth: 416 },
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
      {[
        { title: 'Ventas', value: '$ 1.842.000', delta: '+12 %', data: [120, 135, 128, 150, 162, 158, 181], colors: {} },
        { title: 'Ticket promedio', value: '$ 23.400', delta: '−4 %', data: [26, 25.5, 25, 24.6, 24.1, 23.9, 23.4], colors: RED }
      ].map((kpi) => (
        <article key={kpi.title} style={{ width: 200, flex: '0 0 200px', padding: 14, border: '1px solid #eee', borderRadius: 12, display: 'grid', gap: 6 }}>
          <span style={{ fontSize: 12, color: '#666' }}>{kpi.title}</span>
          <strong style={{ fontSize: 20 }}>{kpi.value}</strong>
          <span style={{ fontSize: 12 }}>{kpi.delta} vs. semana anterior</span>
          <KpiSparkChart data={kpi.data} ariaLabel={`${kpi.title}: ${kpi.delta} vs. semana anterior`} {...kpi.colors} />
        </article>
      ))}
    </div>
  )
}
