import React, { useState } from 'react'
import { type Meta, type StoryObj } from '@storybook/react'
import { RecipientPicker } from './index'

const ITEMS = [
  { id: 'c1', label: 'Ana Pérez', detail: '300 111 2233' },
  { id: 'c2', label: 'Bruno', detail: '+1 555 123 4567', disabled: true, disabledReason: 'Solo celulares de Colombia' }
]

const meta = {
  title: 'organisms/RecipientPicker',
  component: RecipientPicker,
  args: {
    sources: [{ id: 'CLIENTS', label: 'Clientes' }, { id: 'WHATSAPP', label: 'Contactos de WhatsApp' }],
    source: 'CLIENTS',
    onSourceChange: () => undefined,
    items: ITEMS,
    selected: [],
    onChange: () => undefined,
    query: '',
    onQueryChange: () => undefined
  }
} satisfies Meta<typeof RecipientPicker>

export default meta
type Story = StoryObj<typeof meta>

export const Multiple: Story = {
  name: 'Varios destinatarios',
  render: args => {
    const [source, setSource] = useState('CLIENTS')
    const [selected, setSelected] = useState<string[]>([])
    const [query, setQuery] = useState('')
    return <div style={{ maxWidth: 480 }}><RecipientPicker {...args} source={source} onSourceChange={setSource} selected={selected} onChange={setSelected} query={query} onQueryChange={setQuery} /></div>
  }
}

export const ErrorAlCargar: Story = { name: 'Error al cargar', args: { error: 'El WhatsApp del comercio no está conectado.', onRetry: () => undefined } }
