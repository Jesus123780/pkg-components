import React, { useState } from 'react'
import { type Meta, type StoryObj } from '@storybook/react'
import { WhatsAppComposer } from './index'

const meta = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Editor de mensajes con vista previa del texto y de la imagen adjunta. Mantén `value` sincronizado con `onChange`.\n\n' +
          'Prueba el límite `maxLength` y los saltos de línea. Usa `validateImage` antes de conservar el archivo en `onImageChange`. La historia solo presenta la composición del mensaje.'
      }
    }
  },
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
      <div style={{ maxWidth: 560, marginInline: 'auto' }}>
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
