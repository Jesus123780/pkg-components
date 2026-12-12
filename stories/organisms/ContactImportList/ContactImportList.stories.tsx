import React, { useState } from 'react'
import { type Meta, type StoryObj } from '@storybook/react'
import { ContactImportList } from './index'

const meta = {
  title: 'organisms/ContactImportList',
  component: ContactImportList,
  args: {
    items: [
      { id: '573001112233', label: 'Ana Pérez', detail: '300 111 2233' },
      { id: '573004445566', label: 'Carlos', detail: '300 444 5566', tag: 'Solo chat' },
      { id: '573007778899', label: 'Laura', detail: '300 777 8899', disabled: true, disabledReason: 'Ya es cliente' }
    ],
    selected: [],
    onChange: () => undefined
  }
} satisfies Meta<typeof ContactImportList>

export default meta
type Story = StoryObj<typeof meta>

export const Seleccion: Story = {
  name: 'Selección de contactos',
  render: args => {
    const [selected, setSelected] = useState<string[]>([])
    return <div style={{ maxWidth: 480 }}><ContactImportList {...args} selected={selected} onChange={setSelected} /></div>
  }
}
