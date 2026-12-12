import React, { useState } from 'react'
import { type Meta, type StoryObj } from '@storybook/react'
import { WhatsAppComposer } from './index'

const meta = {
  title: 'organisms/WhatsAppComposer',
  component: WhatsAppComposer,
  args: { id: 'mensaje', value: '', onChange: () => undefined, maxLength: 4096 }
} satisfies Meta<typeof WhatsAppComposer>

export default meta
type Story = StoryObj<typeof meta>

export const ConImagen: Story = {
  name: 'Texto con formato, emojis e imagen',
  render: args => {
    const [value, setValue] = useState('*Promo* de hoy 🍕\n- 2x1 en pizzas\n> Solo hasta las 10 p. m.')
    const [image, setImage] = useState<File | null>(null)
    return (
      <div style={{ maxWidth: 460 }}>
        <WhatsAppComposer
          {...args}
          value={value}
          onChange={setValue}
          maxLength={image !== null ? 1024 : 4096}
          image={image}
          onImageChange={setImage}
          validateImage={file => (file.size > 5 * 1024 * 1024 ? 'La imagen supera 5 MB.' : null)}
          imageHint='JPG, PNG o WebP · máx. 5 MB'
        />
      </div>
    )
  }
}
