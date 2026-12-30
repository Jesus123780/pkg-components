import type { Meta, StoryObj } from '@storybook/react'
import { fn } from '@storybook/test'
import React, { useState } from 'react'
import { AwesomeModal } from '../../../../organisms/AwesomeModal'
import type { FilterSelection } from './FilterConfigsViewer'
import { Query } from '.'
import { FILTER_TABS } from './mock'

const meta = {
  title: 'pages/GenerateSales/Filtrar productos',
  component: Query,
  parameters: { layout: 'fullscreen' },
  args: {
    sort: { field: '', direction: 'asc' },
    setSort: fn(),
    fields: [],
    dataFilter: FILTER_TABS,
    onApplyFilters: fn()
  },
  render: function Render (args) {
    const [selection, setSelection] = useState<FilterSelection>(args.selection ?? {})
    return (
      <AwesomeModal show title='Filtrar productos' size='small' footer={false} customHeight='auto' height='min-content'>
        <Query
          {...args}
          selection={selection}
          onSelectionChange={setSelection}
          onClearFilters={() => { setSelection({}) }}
          totalActiveFilters={Object.values(selection).reduce((total, ids) => total + ids.size, 0)}
        />
      </AwesomeModal>
    )
  }
} satisfies Meta<typeof Query>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const WithSelection: Story = {
  args: {
    selection: { SORTING: new Set(['ProPrice:ASC']), AVAILABILITY: new Set(['ACTIVE']), PRODUCT_CATEGORIES: new Set(['Bebidas', 'Combos']) }
  }
}

export const LoadError: Story = { args: { errorFilter: new Error('sin conexión') } }

export const Loading: Story = { args: { loadingFilter: true } }
