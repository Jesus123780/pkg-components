import { ProductCheckout } from './index'
import { mockDataProduct } from './mockData'

export default {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Revisa un producto antes de finalizar la compra. `product` agrupa la cantidad, los datos del artículo, los extras y las opciones elegidas.\n\n' +
          'Proporciona `sumProduct` para calcular el importe y `numberFormat` para presentarlo. Gestiona la edición y la eliminación con `handleEditProduct` y `handleDeleteItemShopping`.'
      }
    }
  },
  title: 'organisms/ProductCheckout',
  component: ProductCheckout,
  argTypes: {
    product: { control: 'object', description: 'Producto y opciones elegidas para esta línea.' }
  }
}

export const Default = {
  args: {
    product: mockDataProduct,
    sumProduct: (price: number, delivery: number, quantity: number) => price * quantity + Number(delivery)
  }
}
