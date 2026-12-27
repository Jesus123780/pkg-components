import { type ProductFood } from '../../pages/GenerateSales/types'
import { type StatusTone } from '../../atoms/StatusTag'

interface ExtProductFoodSubOptional {
  __typename: string
  pId: string
  opExPid: string | null
  idStore: string
  opSubExPid: string
  OptionalSubProName: string
  exCodeOptionExtra: string
  exCode: string
  state: number
  pDatCre: string
  pDatMod: string
  check: boolean
}

export interface ExtProductFoodOptional {
  __typename: string
  pId: string
  opExPid: string
  OptionalProName: string
  state: number
  code: string
  numbersOptionalOnly: number
  pDatCre: string
  required: number
  pDatMod: string
  ExtProductFoodsSubOptionalAll: ExtProductFoodSubOptional[]
}
export interface MiniCardProductProps extends ProductFood {
  /**
   * 'default': tarjeta del carrito/venta.
   * 'catalog': tarjeta de catálogo (imagen, nombre, código de barras, SKU, disponible, precio y "+").
   */
  variant?: 'default' | 'catalog'
  /** Unidad de medida (KILOGRAM, POUND…). Junto al precio; en una línea del carrito, junto a la cantidad. */
  measureUnit?: string | null
  /** catalog: código de barras a dibujar (Code 128). */
  barcode?: string | null
  /** catalog: SKU / código interno. */
  sku?: string | null
  /** catalog: precio ya formateado. */
  priceLabel?: string
  /** catalog: texto de disponibilidad (p. ej. "Disponible: 8"). */
  availabilityLabel?: string
  /** catalog: si se indica, la disponibilidad se pinta como StatusTag con este tono. */
  availabilityTone?: StatusTone
  /** catalog: acción del botón "+". */
  onAdd?: () => void
  /** "N en pedidos" pasa a botón que abre el localizador de unidades comprometidas. */
  onShowCommitments?: (pId: string, pName: string) => void
  /** catalog: deshabilita "+" (p. ej. agotado). */
  addDisabled?: boolean
  /** catalog: resalta la tarjeta (p. ej. recién escaneada). */
  highlighted?: boolean
  /**
   * Tarjeta por defecto al ancho de su celda y con el alto que se le pase (rejillas táctiles).
   * Por defecto false: ancho fijo de 140 px y alto mínimo de 270 px, como siempre.
   */
  fluid?: boolean
  withQuantity?: boolean
  showDot?: boolean
  openQuantity?: boolean
  manageStock?: boolean
  editable?: boolean
  stock?: number
  /** Units committed to open table tabs (shown as secondary info). */
  reservedStock?: number | null
  /** On hand − committed: what can still be sold (drives the sold-out state). */
  availableStock?: number | null
  /**
   * Units in open tabs and waitlist orders, read from the orders themselves. Shown as «N en pedidos» when the
   * product has no stock control (nothing is reserved, so `reservedStock` stays at 0).
   */
  openOrderUnits?: number | null
  discount: number | string
  hoverFree?: boolean
  editing?: boolean
  withStock?: boolean
  /** Muestra la insignia ver/editar producto (requiere permiso de edición). */
  canEditProduct?: boolean
  free?: boolean
  shadow?: string
  canDelete?: boolean
  render: React.ReactNode | null
  style?: React.CSSProperties & {
    quantity_container?: React.CSSProperties
  }
  plainPrice?: number | string
  height?: number
  showDiscount?: boolean
  handleDecrement?: () => void
  handleComment?: () => void
  handleDelete?: () => void
  handleFreeProducts?: () => void
  handleIncrement?: () => void
  handleSuccessUpdateQuantity?: () => void
  handleCancelUpdateQuantity?: () => void
  handleChangeQuantity?: (event: { target: { name: string, value: string | number } }) => void
  handleToggleEditingStatus?: () => void
  handleGetSubItems?: () => void
  /** Muestra en el pie el botón para elegir de qué origen salen las unidades; sin él no aparece. */
  onOrigin?: () => void
  /** Origen elegido («Salen de: …»); vacío o null = automático. */
  stockOriginLabel?: string | null
}
