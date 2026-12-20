import type { Meta, StoryObj } from '@storybook/react'

import { ActiveFilters } from './index'

const meta: Meta<typeof ActiveFilters> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Fichas con los filtros aplicados a una vista. Cada ficha se quita por separado; «Limpiar filtros» aparece con dos o más filtros removibles. Sin filtros no renderiza nada.'
      }
    }
  },
  title: 'molecules/ActiveFilters',
  component: ActiveFilters
}
export default meta

type Story = StoryObj<typeof ActiveFilters>

const noop = (): void => {}

export const UnFiltro: Story = {
  args: { items: [{ id: 'supplier', label: 'Proveedor', value: 'Distribuidora Sur', onRemove: noop }] }
}

export const Varios: Story = {
  args: {
    items: [
      { id: 'period', label: 'Periodo', value: 'Últimos 3 meses', onRemove: noop },
      { id: 'supplier', label: 'Proveedor', value: 'Distribuidora Sur S.A.S. con un nombre muy largo', onRemove: noop }
    ],
    onClearAll: noop
  }
}
