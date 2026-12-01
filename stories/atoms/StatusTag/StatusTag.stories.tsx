import type { Meta, StoryObj } from '@storybook/react'
import React from 'react'

import { StatusTag } from './index'

const meta: Meta<typeof StatusTag> = {
  title: 'atoms/StatusTag',
  component: StatusTag,
  args: { tone: 'success', label: 'Activa', size: 'md' }
}

export default meta

type Story = StoryObj<typeof StatusTag>

export const Default: Story = {}

export const AllTones: Story = {
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
      <StatusTag tone='pending' label='Pendiente' />
      <StatusTag tone='progress' label='En preparación' />
      <StatusTag tone='submitted' label='Enviado' />
      <StatusTag tone='review' label='En revisión' />
      <StatusTag tone='success' label='Completado' />
      <StatusTag tone='failed' label='Anulado' />
      <StatusTag tone='expired' label='Archivado' />
    </div>
  )
}
