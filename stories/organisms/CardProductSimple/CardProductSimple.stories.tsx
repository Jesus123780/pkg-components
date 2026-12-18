import { useArgs } from '@storybook/preview-api'
import { fn } from '@storybook/test'
import type { Meta, StoryObj } from '@storybook/react'
import { CardProductSimple } from './index'

const meta: Meta<typeof CardProductSimple> = {
  tags: ['autodocs'],
  component: CardProductSimple,
  title: 'organisms/CardProductSimple',
  parameters: {
    docs: {
      description: {
        component: 'Tarjeta de producto para catálogo y vista previa. Presenta el nombre, la descripción, el precio y el domicilio. El marco **4:3** conserva la imagen completa y centra los formatos verticales y cuadrados.\n\n' +
          'Pasa un archivo en `ProImage`, una ruta de `/api/images/` o una URL de vista previa. `ProPrice` es el precio actual y `ProDescuento` es el importe anterior, no un porcentaje. Compara las variantes con cantidad, edición y eliminación.'
      }
    },
    layout: 'centered'
  },
  args: {
    handleEdit: fn(),
    handleDelete: fn(),
    onTargetClick: fn(),
    handleIncrement: fn(),
    handleDecrement: fn()
  },
  argTypes: {
    pName: { control: 'text', description: 'Nombre visible y texto alternativo de la imagen.' },
    ProDescription: { control: 'text', description: 'Descripción limitada a dos líneas.' },
    ProImage: { control: 'text', description: 'Nombre de archivo, URL absoluta, ruta de la API o vista previa local.' },
    ProPrice: { control: 'number', description: 'Precio de venta.' },
    ProDescuento: { control: 'number', description: 'Precio anterior para calcular el porcentaje. Usa 0 para ocultarlo.' },
    ValueDelivery: { control: 'number', description: 'Costo del domicilio. Con 0 se muestra Gratis.' },
    sum: { control: 'boolean', description: 'Muestra el selector de cantidad en el pie.' },
    ProQuantity: { control: { type: 'number', min: 0 }, description: 'Unidades seleccionadas.' },
    edit: { control: 'boolean', description: 'Permite invocar handleEdit desde la foto.' },
    del: { control: 'boolean', description: 'Permite invocar handleDelete desde la foto.' }
  },
  decorators: [
    Story => <div style={{ maxWidth: 300, margin: 'auto' }}><Story /></div>
  ]
}
export default meta
type Story = StoryObj<typeof CardProductSimple>

const productProps = {
  accept: ['image/*'],
  ProDescription: 'Carne a la parrilla, queso, tocineta y vegetales frescos en pan brioche.',
  ProDescuento: 24000,
  ProImage: 'card-burger.webp',
  ProPrice: 18000,
  pName: 'Hamburguesa de la casa',
  ValueDelivery: 5000
}

export const CardProductSimplePrimary: Story = {
  args: {
    ...productProps
  }
}

export const CardProductSimpleSecondary: Story = {
  args: {
    ...productProps,
    pName: 'Brahma Duplo Malte',
    ProDescription: 'Cerveza en lata de 350 ml.',
    ProImage: 'mini-card-product.avif',
    ProPrice: 5000,
    ProDescuento: 0,
    ValueDelivery: 0
  }
}

export const CardProductFree: Story = {
  args: {
    ...productProps,
    free: true,
    handleFree: true
  }
}

export const CardProductDelete: Story = {
  args: {
    ...productProps,
    free: true,
    handleFree: true,
    del: true
  }
}
export const CardProductEdit: Story = {
  args: {
    ...productProps,
    free: false,
    handleFree: true,
    edit: true
  }
}

export const CardProductEditAndDeleteActions: Story = {
  args: {
    ...productProps,
    free: false,
    handleFree: true,
    edit: true,
    del: true
  }
}

export const CardProductWithQuantity: Story = {
  args: {
    ...productProps,
    free: false,
    handleFree: true,
    edit: true,
    del: true,
    sum: true,
    ProQuantity: 100
  },
  render: function Quantity (args) {
    const [, update] = useArgs()
    return (
      <CardProductSimple
        {...args}
        handleIncrement={event => {
          args.handleIncrement?.(event)
          update({ ProQuantity: Number(args.ProQuantity) + 1 })
        }}
        handleDecrement={event => {
          args.handleDecrement?.(event)
          update({ ProQuantity: Math.max(0, Number(args.ProQuantity) - 1) })
        }}
      />
    )
  }
}
export const CardProductWithDataExtra: Story = {
  name: 'Extras y opciones',
  args: {
    ...productProps,
    dataExtra: [{ extraName: 'Queso cheddar', extraPrice: 2000 }],
    dataOptional: [{ ExtProductFoodsSubOptionalAll: [{ OptionalSubProName: 'Pan integral' }] }]
  }
}
