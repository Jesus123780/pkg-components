import React, { useState } from 'react'
import { type Meta, type StoryObj } from '@storybook/react'
import { RecipientPicker } from './index'

const ITEMS = [
  { id: 'c1', label: 'Ana Pérez', detail: '300 111 2233' },
  { id: 'c2', label: 'Bruno', detail: '+1 555 123 4567', disabled: true, disabledReason: 'Solo celulares de Colombia' }
]

const meta = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Selecciona destinatarios entre varias fuentes. Actualiza `source` y `query` al cambiar de origen o buscar un contacto.\n\n' +
          'Usa `selected` y `onChange` para conservar la selección. Explica las fuentes no disponibles con `unavailableReason` y ofrece `onRetry` si falla la consulta.'
      }
    }
  },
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
