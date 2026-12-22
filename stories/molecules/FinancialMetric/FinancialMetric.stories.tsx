import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'

import { CounterAnimation } from '../CounterAnimation'
import { SegmentedProgress } from '../SegmentedProgress'
import { FinancialMetricCard, FinancialMetricGroup, FinancialMetricStack } from './index'

const meta = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Indicador financiero con concepto, importe, explicación del cálculo (tooltip) y acceso opcional. ' +
          '`FinancialMetricGroup` declara el alcance temporal (periodo o saldo a hoy) y `FinancialMetricStack` apila indicadores derivados junto al principal.\n\n' +
          'Usa `tone` solo cuando el valor lo amerite: un vencido en cero va en `neutral`.'
      }
    }
  },
  title: 'Molecules/FinancialMetric',
  component: FinancialMetricCard,
  args: { label: 'Por pagar', value: '$ 4.250.000', icon: 'IconWallet', description: '12 facturas abiertas', info: 'Total de las facturas registradas − pagos − notas crédito.' },
  decorators: [(Story, context) => <div style={{ maxWidth: context.parameters.wide === true ? 1200 : 360, padding: 16 }}><Story /></div>]
} satisfies Meta<typeof FinancialMetricCard>
export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Primary: Story = { args: { emphasis: 'primary', action: { label: 'Ver facturas por pagar', onClick: () => undefined, pressed: false } } }
export const Danger: Story = { args: { label: 'Vencido', icon: 'IconCalendarAlert', tone: 'danger', value: '$ 1.200.000', description: 'Incluido en el total por pagar', action: { label: 'Ver 3 vencidas', onClick: () => undefined, pressed: false } } }
export const ActiveFilter: Story = { args: { label: 'Próximos 7 días', icon: 'IconCalendarClock', tone: 'warning', value: '$ 800.000', action: { label: 'Quitar filtro', onClick: () => undefined, pressed: true } } }
export const ZeroIsQuiet: Story = { args: { label: 'Vencido', icon: 'IconCalendarAlert', value: '$ 0', description: 'Nada vencido', emphasis: 'compact' } }
export const Loading: Story = { args: { loading: true } }
/** Tarjeta de tablero: ícono de 20 px en contenedor de 40 px e importe mayor. */
export const LargePrimary: Story = { args: { size: 'lg', emphasis: 'primary', label: 'Total por pagar', value: '$ 12.483.336.000,00', description: '8 proveedores con saldo' } }
export const LargeInfo: Story = { args: { size: 'lg', tone: 'info', label: 'Anticipos disponibles', icon: 'IconBanknote', value: '$ 9.600,00', description: '1 proveedor · no descontados' } }
export const WithTrend: Story = { args: { label: 'Compras netas', icon: 'IconBuys', emphasis: 'primary', value: '$ 9.800.000', trend: { direction: 'up', label: '+12 % vs. 1 nov – 19 nov' } } }

/** El importe se anima al cambiar (filtro de fechas, pago registrado); `value` sigue siendo el título y la referencia. */
export const AnimatedValue: Story = {
  args: {
    emphasis: 'primary',
    valueContent: <CounterAnimation animated animation='reel' direction='decrease' duration={900} formatStyle='currency' maximumFractionDigits={0} minimumFractionDigits={0} number={4250000} size='1em' stagger={45} tone='inherit' />
  }
}

export const Dashboard: Story = {
  parameters: { wide: true },
  render: () => (
    <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))' }}>
      <FinancialMetricGroup kind='period' scope='1 dic – 19 dic 2026 · cambia con el filtro de fechas' scopeIcon='IconCalendar' title='Movimientos del periodo'>
        <FinancialMetricCard emphasis='primary' icon='IconBuys' info='Facturas registradas − notas crédito, por fecha contable.' label='Compras netas' value='$ 9.800.000' description='Lo comprado en el periodo, ya descontadas las notas crédito' action={{ label: 'Ver tendencia', onClick: () => undefined }} />
        <FinancialMetricStack>
          <FinancialMetricCard emphasis='compact' icon='IconInvoice' label='Facturas registradas' value='$ 10.300.000' />
          <FinancialMetricCard emphasis='compact' icon='IconCreditNote' label='Notas crédito' value='− $ 500.000' />
        </FinancialMetricStack>
      </FinancialMetricGroup>
      <FinancialMetricGroup kind='balance' scope='Corte: hoy · no depende del periodo' scopeIcon='IconWallet' title='Saldos a hoy'>
        <FinancialMetricCard emphasis='primary' icon='IconWallet' label='Total por pagar' value='$ 4.250.000' description='12 facturas abiertas' action={{ label: 'Ver facturas por pagar', onClick: () => undefined, pressed: false }}>
          <SegmentedProgress hideLegend label='Composición del saldo' segments={[{ id: 'o', label: 'Vencido', value: 1200000, tone: 'failed' }, { id: 's', label: 'Próximos', value: 800000, tone: 'review' }, { id: 'r', label: 'Resto', value: 2250000, tone: 'expired' }]} />
        </FinancialMetricCard>
        <FinancialMetricStack>
          <FinancialMetricCard emphasis='compact' icon='IconCalendarAlert' tone='danger' label='Vencido' value='$ 1.200.000' description='Incluido en el total' action={{ label: 'Ver 3 vencidas', onClick: () => undefined, pressed: false }} />
          <FinancialMetricCard emphasis='compact' icon='IconCalendarClock' tone='warning' label='Vence en 7 días' value='$ 800.000' description='Incluido en el total' action={{ label: 'Ver 2 facturas', onClick: () => undefined, pressed: false }} />
        </FinancialMetricStack>
      </FinancialMetricGroup>
    </div>
  )
}
