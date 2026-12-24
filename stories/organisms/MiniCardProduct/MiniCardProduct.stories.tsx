import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { useArgs, useRef } from '@storybook/preview-api'
import { fn } from '@storybook/test'
import { MiniCardProduct } from './index'
import type { MiniCardProductProps } from './type'

const product = {
  __typename: 'ProductFood',
  sizeId: null,
  colorId: null,
  cId: null,
  dId: null,
  ctId: null,
  fId: null,
  ProUniDisponibles: null,
  ProProtegido: null,
  ProAssurance: null,
  ValueDelivery: null,
  ProStar: 0,
  comment: false,
  edit: false,
  render: null,
  tag: null,
  getOneTags: null,
  pId: 'brahma-duplo',
  pName: 'Brahma Duplo Malte',
  ProDescription: 'Cerveza en lata de 350 ml',
  ProImage: 'mini-card-product.avif',
  ProPrice: '$ 5.000',
  ProQuantity: 1,
  ProDescuento: 0,
  discount: 0
}

const inventory = {
  withQuantity: false,
  withStock: true,
  manageStock: true,
  stock: 10,
  height: 300
}

const catalog = {
  variant: 'catalog',
  withQuantity: false,
  sku: 'BEB-035',
  barcode: '7701234567890',
  priceLabel: '$ 5.000',
  availabilityLabel: '8 disponibles',
  availabilityTone: 'success'
} as const

const meta = {
  title: 'organisms/MiniCardProduct',
  component: MiniCardProduct,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: {
      canvas: { layout: 'centered' },
      description: {
        component: `Usa **default** para gestionar una línea de venta y **catalog** para mostrar su SKU, código de barras y botón de compra.

En la primera tarjeta, pulsa **+** o **−** para cambiar la cantidad. Pulsa la cifra para editarla con el teclado. La aplicación controla la cantidad y la edición. Aquí se actualizan en **Controls** y las acciones externas se registran en **Actions**.

### Cómo mostrar las existencias

Activa \`withStock\` y \`manageStock\` en la tarjeta de venta. Por ejemplo, si hay 10 unidades y 3 están en pedidos, envía \`stock={10}\`, \`reservedStock={3}\` y \`availableStock={7}\`. Si omites \`availableStock\`, la tarjeta usa las 10 unidades de \`stock\` sin restar las reservas.

En catálogo, proporciona el texto de disponibilidad y desactiva **+** con \`addDisabled\` cuando corresponda.`
      }
    },
    controls: {
      include: [
        'variant', 'pName', 'ProDescription', 'ProPrice', 'highlighted',
        'withQuantity', 'openQuantity', 'ProQuantity', 'editable', 'editing',
        'canDelete', 'free', 'hoverFree', 'withStock', 'manageStock', 'stock',
        'reservedStock', 'availableStock', 'openOrderUnits', 'canEditProduct', 'barcode', 'sku',
        'priceLabel', 'availabilityLabel', 'availabilityTone', 'addDisabled'
      ]
    }
  },
  args: {
    ...product,
    onAdd: fn(),
    variant: 'default',
    withQuantity: true,
    openQuantity: true,
    editable: true,
    editing: false,
    onClick: fn(),
    handleDelete: fn(),
    handleComment: fn(),
    onShowCommitments: fn()
  },
  argTypes: {
    variant: { options: ['default', 'catalog'], control: 'radio', description: 'Tarjeta de venta o de catálogo.' },
    pName: { control: 'text', description: 'Nombre visible y referencia para las acciones accesibles.' },
    ProDescription: { control: 'text', description: 'Descripción breve en la tarjeta de venta.' },
    ProPrice: { control: 'text', description: 'Precio visible. Incluye la moneda y los separadores que quieras mostrar.' },
    highlighted: { control: 'boolean', description: 'Resalta el producto, por ejemplo después de escanearlo.' },
    withQuantity: { control: 'boolean', description: 'Muestra el selector flotante de cantidad.' },
    openQuantity: { control: 'boolean', description: 'Expande el selector para mostrar el valor y ambos botones.' },
    ProQuantity: { control: { type: 'number', min: 1, step: 1 }, description: 'Unidades de esta línea de venta.' },
    editable: { control: 'boolean', description: 'Permite editar la cantidad y habilita las acciones de línea junto con canDelete.' },
    editing: { control: 'boolean', description: 'Muestra el campo numérico si editable está activo.' },
    canDelete: { control: 'boolean', description: 'Muestra los botones de eliminar y comentar cuando editable está activo.' },
    free: { control: 'boolean', description: 'Muestra la etiqueta Gratis. El precio lo proporciona la aplicación.' },
    hoverFree: { control: 'boolean', description: 'Revela la acción de cortesía al pasar el cursor.' },
    withStock: { control: 'boolean', description: 'Muestra las existencias si manageStock está activo.' },
    manageStock: { control: 'boolean', description: 'Aplica escala de grises si no quedan unidades para vender.' },
    stock: { control: 'number', description: 'Existencias físicas, incluidas las unidades apartadas.' },
    reservedStock: { control: 'number', description: 'Unidades apartadas. Si superan las existencias, se muestra Inventario inconsistente.' },
    openOrderUnits: { control: 'number', description: 'Unidades en mesas y lista de espera. Se muestra como «N en pedidos» cuando el producto no controla inventario.' },
    availableStock: { control: 'number', description: 'Unidades vendibles calculadas por la aplicación. Tiene prioridad sobre stock.' },
    canEditProduct: { control: 'boolean', description: 'Con withStock y pId, muestra el enlace de edición. Actívalo solo con permiso.' },
    barcode: { control: 'text', description: 'Código 128. Déjalo vacío para ver el estado sin código.' },
    sku: { control: 'text', description: 'Referencia interna del catálogo.' },
    priceLabel: { control: 'text', description: 'Precio de catálogo ya formateado. Si se omite, se usa ProPrice.' },
    availabilityLabel: { control: 'text', description: 'Texto de disponibilidad del catálogo.' },
    availabilityTone: {
      control: 'select',
      options: ['success', 'pending', 'review', 'failed', 'progress', 'submitted', 'expired', 'refunded'],
      description: 'Convierte el texto de disponibilidad en una etiqueta de estado.'
    },
    addDisabled: { control: 'boolean', description: 'Desactiva el botón de agregar del catálogo.' }
  },
  render: function Preview (args) {
    const [, update] = useArgs<MiniCardProductProps>()
    const original = useRef(args.ProQuantity)
    const quantity = Number(args.ProQuantity)
    return (
      <div style={{ margin: '0 auto', padding: '32px 12px 12px', width: args.variant === 'catalog' ? 220 : 'fit-content' }}>
        <MiniCardProduct
          {...args}
          handleIncrement={() => update({ ProQuantity: quantity + 1, openQuantity: true })}
          handleDecrement={() => update({ ProQuantity: Math.max(1, quantity - 1) })}
          handleToggleEditingStatus={() => {
            // eslint-disable-next-line
            if (!args.editable) return
            original.current = quantity
            update({ editing: true })
          }}
          handleChangeQuantity={({ target }) => update({ ProQuantity: Number(target.value) })}
          handleSuccessUpdateQuantity={() => update({ editing: false })}
          handleCancelUpdateQuantity={() => update({ editing: false, ProQuantity: original.current })}
  // eslint-disable-next-line
          handleFreeProducts={() => update({ free: !args.free })}
        />
      </div>
    )
  }
} satisfies Meta<typeof MiniCardProduct>

export default meta
type Story = StoryObj<typeof meta>

export const MiniCardProductPrimary: Story = {
  name: 'Venta interactiva',
  parameters: {
    docs: {
      description: {
        story: 'El ejemplo mantiene un mínimo de una unidad. La aplicación decide qué hacer cuando se intenta quitar la última.'
      },
      source: {
        language: 'tsx',
        code: `// producto contiene los datos de la línea de venta.
const [cantidad, setCantidad] = useState(1)
const [borrador, setBorrador] = useState<number | null>(null)

return (
  <MiniCardProduct
    {...producto}
    withQuantity
    openQuantity
    editable
    ProQuantity={borrador ?? cantidad}
    editing={borrador !== null}
    handleIncrement={() => setCantidad(n => n + 1)}
    handleDecrement={() => setCantidad(n => Math.max(1, n - 1))}
    handleToggleEditingStatus={() => setBorrador(cantidad)}
    handleChangeQuantity={({ target }) => setBorrador(Number(target.value))}
    handleCancelUpdateQuantity={() => setBorrador(null)}
    handleSuccessUpdateQuantity={() => {
      setCantidad(borrador ?? cantidad)
      setBorrador(null)
    }}
  />
)`
      }
    }
  }
}

export const MiniCardProductQuantity: Story = {
  name: 'Editar cantidad',
  args: { editing: true, ProQuantity: 3 },
  parameters: { docs: { description: { story: 'Escribe hasta cuatro dígitos. Enter confirma y Escape recupera el valor anterior. Confirmar cero o un campo vacío cancela la edición.' } } }
}

export const MiniCardProductFree: Story = {
  name: 'Producto de cortesía',
  args: { free: true, hoverFree: true, withQuantity: false },
  parameters: { docs: { description: { story: 'Pasa el cursor por la tarjeta y pulsa la franja superior para alternar la cortesía con handleFreeProducts.' } } }
}

export const MiniCardProductCanDeleted: Story = {
  name: 'Eliminar o comentar',
  args: { canDelete: true, editable: true },
  parameters: { docs: { description: { story: 'Los botones llaman a handleDelete y handleComment sin activar onClick. Revisa los eventos en Actions.' } } }
}

export const MiniCardProductOnlyStock: Story = {
  name: 'Existencias sin reservas',
  args: inventory
}

export const MiniCardProductShowInfo: Story = {
  name: 'Unidades en pedidos',
  args: { ...inventory, reservedStock: 3, availableStock: 7 },
  parameters: { docs: { description: { story: 'Pulsa «3 en pedidos» para invocar onShowCommitments con el identificador y el nombre del producto. Si omites la función, la cifra se muestra como texto.' } } }
}

/** Sin control de inventario no hay disponibilidad que mostrar: solo avisa de lo que ya está en mesas o en espera. */
export const SinInventarioEnPedidos: Story = {
  name: 'Sin inventario, ya en pedidos',
  args: { ...inventory, manageStock: false, stock: 0, reservedStock: 0, availableStock: 0, openOrderUnits: 2 }
}

export const TodoReservado: Story = {
  name: 'Todo reservado',
  args: { ...inventory, reservedStock: 10, availableStock: 0 }
}

export const InventarioInconsistente: Story = {
  name: 'Inventario inconsistente',
  args: { ...inventory, stock: 2, reservedStock: 3, availableStock: 0 }
}

export const ConOrigen: Story = {
  name: 'Con origen elegido',
  args: { ...inventory, showDot: true, onOrigin: () => {}, stockOriginLabel: 'Comprado a Andina' }
}

export const Catalogo: Story = {
  name: 'Catálogo con código de barras',
  args: catalog,
  parameters: { docs: { description: { story: 'La imagen ejecuta onClick y el botón + ejecuta onAdd. Si omites onAdd, el botón desaparece.' } } }
}

export const CatalogoAgotado: Story = {
  name: 'Catálogo agotado y sin código',
  args: {
    ...catalog,
    barcode: '',
    availabilityLabel: 'Agotado',
    availabilityTone: 'failed',
    manageStock: true,
    availableStock: 0,
    addDisabled: true
  }
}
