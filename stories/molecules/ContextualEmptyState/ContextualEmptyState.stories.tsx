import type { Meta, StoryObj } from '@storybook/react'
import React from 'react'

import { ContextualEmptyState } from './index'

const meta: Meta<typeof ContextualEmptyState> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Estado vacío compacto para tarjetas, gráficas y tablas. Explica el motivo (sin registros, periodo sin movimientos, filtro sin resultados, error) y ofrece solo las acciones que aplican y que el usuario puede ejecutar.'
      }
    }
  },
  title: 'molecules/ContextualEmptyState',
  component: ContextualEmptyState
}
export default meta

type Story = StoryObj<typeof ContextualEmptyState>

const noop = (): void => {}

export const SinRegistros: Story = {
  args: {
    icon: 'IconPurchaseTrend',
    tone: 'info',
    title: 'Aún no hay compras registradas',
    description: 'Registra tu primera factura de proveedor para ver cómo evolucionan tus compras.',
    actions: [{ id: 'register', label: 'Registrar primera compra', onClick: noop, variant: 'primary', icon: 'IconPlus' }]
  }
}

export const PeriodoSinMovimientos: Story = {
  args: {
    icon: 'IconCalendarEmpty',
    title: 'Sin compras entre el 1 y el 19 de diciembre',
    description: 'No hay facturas ni notas crédito en este periodo.',
    actions: [{ id: 'period', label: 'Ver los últimos 3 meses', onClick: noop }]
  }
}

export const FiltroSinResultados: Story = {
  args: {
    icon: 'IconFilterOff',
    tone: 'warning',
    title: 'Distribuidora Sur no tiene compras en este periodo',
    description: 'Hay compras de otros proveedores.',
    actions: [
      { id: 'all', label: 'Mostrar todos los proveedores', onClick: noop },
      { id: 'clear', label: 'Limpiar filtros', onClick: noop, variant: 'link' }
    ]
  }
}

export const ErrorDeConsulta: Story = {
  args: {
    icon: 'IconChartAlert',
    tone: 'error',
    title: 'No se pudo consultar la información',
    description: 'Revisa la conexión e inténtalo de nuevo. No se muestran cifras sin confirmar.',
    actions: [{ id: 'retry', label: 'Reintentar', onClick: noop }]
  }
}

export const Apilado: Story = {
  args: { ...SinRegistros.args, layout: 'stacked' }
}

export const Contenedor: Story = {
  render: (args) => <div style={{ maxWidth: 520 }}><ContextualEmptyState {...args} /></div>,
  args: FiltroSinResultados.args
}

/** Inside a host that already draws the frame (a dashboard widget): no frame of its own, centered. */
export const SinMarcoEnWidget: Story = {
  render: (args) => (
    <div style={{ containerType: 'size', width: 260, height: 320, border: '1px solid #e3e3e3', borderRadius: 12 }}>
      <ContextualEmptyState {...args} />
    </div>
  ),
  args: { ...SinRegistros.args, actions: [], layout: 'stacked', appearance: 'plain' }
}
