import { Bill } from './index'

export default {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Presenta el recibo de una compra con los datos de la tienda, el cliente y las líneas de producto.\n\n' +
          'Usa `products` para las líneas y `total` para el importe final. Revisa las cantidades y los descuentos con el mismo formato de moneda que se usa en la venta.'
      }
    }
  },
  title: 'organisms/Bill',
  component: Bill,
  argTypes: {
    client: { description: 'Datos del comprador.', control: 'object' },
    products: { description: 'Líneas de venta con cantidad y precio unitario.', control: 'object' },
    restaurant: { description: 'Comercio y medio de pago.', control: 'object' },
    total: { description: 'Total de la compra.', control: 'number' }
  }
}

export const Default = {
  args: {
    client: { clientName: 'Ana', clientLastName: 'Díaz', ClientAddress: 'Recogida en tienda', clientNumber: '—' },
    restaurant: { storeName: 'Café del Parque', ref: 'V-025', paymentMethod: 'Efectivo', address: 'Plaza Central', tlf: '—', NitStore: '—' },
    bill: { date: '20/02/2026' },
    products: [
      { pName: 'Café americano', ProQuantity: 2, unitPrice: 4500 },
      { pName: 'Pan de queso', ProQuantity: 1, unitPrice: 3000 }
    ],
    total: 12000
  }
}
