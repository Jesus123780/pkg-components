import type { StoryObj } from '@storybook/react'
import { List } from './index'

export default {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Agrupa las opciones de un producto en `list.cards`. Cada opción necesita `id` y `title` para distinguirla al editar o eliminar.\n\n' +
          'Conecta `editOneItem` y `removeOneItem` con la lista correspondiente. Mantén `selectedItem` sincronizado para que la edición afecte a la opción elegida.'
      }
    }
  },
  title: 'organisms/List',
  component: List
}

export const TemplateList: StoryObj<typeof List> = {
  args: {
    listID: 'salsas',
    list: {
      id: 'salsas',
      cards: [{ id: 'ajo', title: 'Salsa de ajo' }, { id: 'mostaza', title: 'Mostaza' }]
    }
  }
}
