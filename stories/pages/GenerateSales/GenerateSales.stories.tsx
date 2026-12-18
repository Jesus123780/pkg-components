import type { Meta, StoryObj } from '@storybook/react'
import { GenerateSales } from './index'
import { products, data } from './mock'
import { data as dataCategorie } from '../../organisms/CategorieProducts/mockData'

const meta: Meta<typeof GenerateSales> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      story: { inline: false, height: 440 },
      description: {
        component: 'Integra el catálogo y el carrito de la venta. La pantalla combina datos del cliente, categorías y acciones del pedido.\n\n' +
          'Prueba el estado de carga con `isLoading` y revisa la distribución al cambiar el ancho. Consulta **GenerateSales / Skeletons** para inspeccionar los marcadores de carga de forma aislada.'
      }
    }
  },
  component: GenerateSales,
  title: 'pages/GenerateSales',
  args: {
    show: true,
    openAside: false,
    client: {
      clientName: 'Jesus Juvinao Perez, Martines',
      ccClient: '104778787985',
      ClientAddress: 'Carrera 11 # 454 c',
      clientNumber: '+57 300 456 7890'
    },
    isLoading: false,
    propsSliderCategory: {
      data: dataCategorie,
      handleChangeCheck: () => {},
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
  },
  argTypes: {
    productsFood: {
      control: {
        type: 'object'
      }
    },
    data: {
      control: {
        type: 'object'
      }
    }
  }
}

export default meta

type Story = StoryObj<typeof GenerateSales>

export const Primary: Story = {
  args: {
    show: true,
    productsFood: products,
    data
  }
}
