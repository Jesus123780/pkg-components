import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import DEFAULTBANNER from '../../../public/Images/DEFAULTBANNER.png'
import { type ProductAvailableRecord, type ProductFood } from '../../pages/GenerateSales/types'
import { ProductAvailabilityProvider } from './Context/ProductAvailabilityContext'
import { CardProducts } from './index'

const meta: Meta<typeof CardProducts> = {
  component: CardProducts,
  title: 'organisms/CardProducts',
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: [
          'Tarjeta de producto del catálogo: nombre, descripción, precio, descuento, imagen, acciones de edición y horario de disponibilidad.',
          '',
          '- **Precio**: `ProPrice <= 0` se muestra como «Gratis».',
          '- **Descuento**: `ProDescuento > 0` muestra el valor y, con `showDiscount`, la insignia de porcentaje.',
          '- **Disponibilidad**: se calcula con la hora local a partir de `product_availables` (o `getAllAvailableProduct`). `dayAvailable` va de 0 (domingo) a 6 (sábado); `startDate`/`endDate` en `HH:mm`; sin hora es todo el día; `start > end` cruza la medianoche; `state !== 1` se ignora. Sin registros: «Siempre disponible».',
          '- **Panel de horario**: se abre desde el indicador y se cierra con clic fuera, Escape, pérdida de foco, ventana oculta, al salir el puntero (no táctil) o al usar una acción.',
          '- **Varias tarjetas**: dentro de `ProductAvailabilityProvider` solo una puede tener el panel abierto.',
          '- **`isVisible`**: en `false` solo se pinta el contenedor (contenido diferido).'
        ].join('\n')
      }
    }
  },
  argTypes: {
    food: { control: 'object' },
    image: { control: false },
    setRef: { control: false },
    onClick: { action: 'onClick' },
    redirect: { action: 'redirect' },
    handleDelete: { action: 'handleDelete' }
  },
  decorators: [
    (Story) => (
      <div style={{ width: 300 }}>
        <Story />
      </div>
    )
  ]
}
export default meta
type Story = StoryObj<typeof CardProducts>

/** Storybook resolves the PNG import to a URL string; Next.js to `{ src }`. */
const bannerSrc: string = typeof DEFAULTBANNER === 'string' ? DEFAULTBANNER : DEFAULTBANNER?.src

/** Demo data: only for stories. */
const productProps = {
  ProDescription: 'Hamburguesa doble carne con queso cheddar y papas',
  ProDescuento: 0,
  ProImage: bannerSrc,
  ProPrice: 1500.01,
  pName: 'Hamburguesa doble',
  fId: null,
  pId: null,
  cId: null,
  colorId: null,
  ctId: null,
  dId: null,
  editing: false,
  edit: false,
  ProAssurance: null,
  ProDelivery: 0,
  ProHeight: null,
  ProOutstanding: 0,
  ProProtegido: null,
  ProQuantity: null,
  ProStar: 0,
  ProUniDisponibles: null,
  ProVoltaje: null,
  ProWeight: undefined,
  pDatCre: '',
  pDatMod: '',
  pState: 1,
  sTateLogistic: 0,
  sizeId: null,
  tag: null,
  ValueDelivery: null,
  area: null,
  comment: false,
  dataExtra: [],
  dataOptional: [],
  feat: null,
  getOneTags: null,
  onClick: () => {},
  render: null,
  __typename: 'ProductFood'
} as unknown as ProductFood

/*
 * Availability depends on the viewer's local time, so the schedules are
 * built relative to "now" to keep each story in the state it names.
 */
const now = new Date()
const today = now.getDay()
const hour = now.getHours()
const hh = (value: number): string => `${String((value + 24) % 24).padStart(2, '0')}:00`
const slot = (day: number, startDate: string | null = null, endDate: string | null = null): ProductAvailableRecord => ({
  dayAvailable: day,
  startDate,
  endDate,
  state: 1
})
const withSchedule = (records: ProductAvailableRecord[], extra: Partial<ProductFood> = {}): ProductFood => ({
  ...productProps,
  ...extra,
  product_availables: records
})

export const Primary: Story = {
  args: {
    isVisible: true,
    food: productProps,
    loading: false
  }
}

/** Estado de carga del contenedor. */
export const Loading: Story = {
  args: { ...Primary.args, loading: true }
}

/** `ProDescuento > 0`: valor de descuento e insignia de porcentaje. */
export const WithDiscount: Story = {
  args: { ...Primary.args, food: { ...productProps, ProPrice: 20000, ProDescuento: 25000 } }
}

/** `ProPrice <= 0` se muestra como «Gratis». */
export const Free: Story = {
  args: { ...Primary.args, food: { ...productProps, ProPrice: 0 } }
}

/** Sin acciones de edición (`isEdit = false`), p. ej. en la vista de venta. */
export const ReadOnly: Story = {
  args: { ...Primary.args, isEdit: false }
}

/** Sin indicador de horario (`showAvailability = false`). */
export const WithoutAvailability: Story = {
  args: { ...Primary.args, showAvailability: false }
}

/** Franja de hoy que contiene la hora actual: disponible ahora. */
export const AvailableNow: Story = {
  args: {
    ...Primary.args,
    food: withSchedule([slot(today, hh(hour - 1), hh(hour + 2)), slot((today + 1) % 7)])
  }
}

/** Franja de hoy que aún no empieza: muestra la próxima apertura. */
export const Upcoming: Story = {
  args: {
    ...Primary.args,
    food: withSchedule([slot(today, hh(hour + 1), hh(hour + 3))])
  }
}

/** Sin franjas hoy: cerrado, con la próxima apertura en otro día. */
export const ClosedToday: Story = {
  args: {
    ...Primary.args,
    food: withSchedule([slot((today + 2) % 7, '08:00', '14:00')])
  }
}

/** Franja que cruza la medianoche (`startDate > endDate`). */
export const Overnight: Story = {
  args: {
    ...Primary.args,
    food: withSchedule([slot(today, '20:00', '02:00'), slot((today + 1) % 7, '20:00', '02:00')])
  }
}

/** `isVisible = false`: solo el contenedor, sin contenido. */
export const Hidden: Story = {
  args: { ...Primary.args, isVisible: false }
}

/** `image` reemplaza la imagen por defecto basada en `ProImage`. */
export const CustomImage: Story = {
  args: {
    ...Primary.args,
    image: <img alt='Imagen personalizada' src={bannerSrc} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
  }
}

/** Dentro de `ProductAvailabilityProvider` solo un panel de horario queda abierto a la vez. */
export const SharedAvailabilityPanel: Story = {
  args: { ...Primary.args },
  decorators: [
    (Story) => (
      <ProductAvailabilityProvider>
        <Story />
      </ProductAvailabilityProvider>
    )
  ],
  parameters: { layout: 'padded' },
  render: (args) => (
    <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(2, 300px)' }}>
      <CardProducts {...args} food={withSchedule([slot(today, hh(hour - 1), hh(hour + 2))], { pId: 'story-a' })} />
      <CardProducts {...args} food={withSchedule([slot((today + 2) % 7, '08:00', '14:00')], { pId: 'story-b', pName: 'Papas a la francesa' })} />
    </div>
  )
}
