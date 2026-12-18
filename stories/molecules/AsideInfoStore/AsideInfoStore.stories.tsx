import React from 'react'
import { AsideInfoStore } from './index'
import type { Meta, StoryObj } from '@storybook/react'

const meta: Meta<typeof AsideInfoStore> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      story: { inline: false, height: 440 },
      description: {
        component: 'Contiene la información lateral de una tienda. Inserta el contenido en `children`, controla la apertura con `show` y actualiza ese estado al recibir `handleClose`.\n\n' +
          'Cierra y vuelve a abrir el panel en el ejemplo. El botón de cierre delega la decisión en la vista que lo contiene.'
      }
    }
  },
  title: 'molecules/AsideInfoStore',
  component: AsideInfoStore
}

export default meta

export const TemplateAsideInfoStore: StoryObj<typeof AsideInfoStore> = {
  name: 'Abrir y cerrar la información',
  args: { show: true, children: 'Atención de lunes a viernes, de 8 a 18 h.' },
  render: function Example (args) {
    const [open, setOpen] = React.useState(args.show)
    React.useEffect(() => setOpen(args.show), [args.show])
    return (
      <>
        <button type='button' onClick={() => setOpen(true)}>Ver información de la tienda</button>
        <AsideInfoStore {...args} show={open} handleClose={() => setOpen(false)} />
      </>
    )
  }
}
