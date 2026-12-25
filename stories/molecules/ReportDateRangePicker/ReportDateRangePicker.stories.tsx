import type { Meta, StoryObj } from '@storybook/react'
import React, { useState } from 'react'

import { ReportDateRangePicker, type ReportDateRangePickerProps, type ReportDateRangeValue } from './index'

const meta: Meta<typeof ReportDateRangePicker> = {
  title: 'Molecules/ReportDateRangePicker',
  component: ReportDateRangePicker,
  parameters: { layout: 'padded' }
}

export default meta
type Story = StoryObj<typeof ReportDateRangePicker>

const Controlled = (args: ReportDateRangePickerProps): React.ReactElement => {
  const [value, setValue] = useState<ReportDateRangeValue | null>(args.value)
  return <ReportDateRangePicker {...args} value={value} onChange={setValue} />
}

const base = {
  label: 'Periodo',
  value: { startDate: new Date(2026, 9, 12), endDate: new Date(2026, 10, 18), preset: 'custom' as const },
  maxDate: new Date(2026, 11, 24),
  onChange: () => undefined
}

export const Default: Story = { args: base, render: (args) => <Controlled {...args} /> }

/** Permite quitar el filtro con «Todas las fechas». */
export const WithoutFilter: Story = {
  args: { ...base, value: null, density: 'compact', onClear: () => undefined },
  render: (args) => <Controlled {...args} />
}

/** Solo se eligen días dentro de los límites. */
export const Bounded: Story = {
  args: {
    ...base,
    value: { startDate: new Date(2026, 11, 10), endDate: new Date(2026, 11, 15), preset: 'custom' },
    minDate: new Date(2026, 11, 5)
  },
  render: (args) => <Controlled {...args} />
}
