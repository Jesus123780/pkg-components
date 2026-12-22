import type { Meta, StoryObj } from '@storybook/react'
import React, { useState } from 'react'

import { CursorPagination } from './index'

const meta: Meta<typeof CursorPagination> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Anterior / Siguiente para listas paginadas por cursor: el servidor indica si hay más filas y no se calcula el total de páginas.'
      }
    }
  },
  title: 'molecules/CursorPagination',
  component: CursorPagination
}
export default meta

type Story = StoryObj<typeof CursorPagination>

const Demo = (): React.ReactElement => {
  const [page, setPage] = useState(0)
  const pages = 4
  return (
    <CursorPagination
      hasNext={page < pages - 1}
      hasPrevious={page > 0}
      label={`${page * 6 + 1}–${page * 6 + 6} de ${pages * 6}`}
      onNext={() => setPage(value => value + 1)}
      onPrevious={() => setPage(value => value - 1)}
    />
  )
}

export const Default: Story = { render: () => <Demo /> }
