import React from 'react'
import { type Meta, type StoryObj } from '@storybook/react'
import { CategoriesProducts } from './index'
import { data } from './mockData'
import { type Root } from './types'

export default {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Permite recorrer las categorías del catálogo. Proporciona las categorías en `data` y configura cuántas se ven según el ancho con `breakpoints`.\n\n' +
          'Usa `manageLabel` para obtener la etiqueta que se muestra y `handleChangeCheck` para sincronizar la selección con la lista de productos.'
      }
    }
  },
  title: 'organisms/CategorieProducts',
  component: CategoriesProducts
} as Meta<typeof CategoriesProducts>

type Story = StoryObj<typeof CategoriesProducts>

export const MainCategorieProducts: Story = (args: any) => (
  <CategoriesProducts {...args} />
)

MainCategorieProducts.args = {
  data: data as Root[],
  breakpoints: {
    320: {
      spaceBetween: 12,
      slidesPerView: 'auto'
    },
    560: {
      spaceBetween: 12,
      slidesPerView: 'auto'

    },
    960: {
      spaceBetween: 12,
      slidesPerView: 'auto'

    },
    1440: {
      spaceBetween: 16,
      slidesPerView: 'auto'

    },
    1818: {
      spaceBetween: 16,
      slidesPerView: 'auto'

    }
  }
}

/** Sin conteo: para listas de categorías que no traen productos ni totalCount (p. ej. filtros). */
export const WithoutCount: Story = (args: any) => (
  <CategoriesProducts {...args} />
)

WithoutCount.args = {
  ...MainCategorieProducts.args,
  showCount: false
}
