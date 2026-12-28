import { type StatusTone } from '../../atoms/StatusTag'

export interface StockAvailabilityInput {
  manageStock?: boolean | null
  /** Existencias físicas. */
  stock?: number | null
  /** Unidades apartadas en mesas y lista de espera. */
  reservedStock?: number | null
  /** Existencias menos lo apartado, calculado por el servidor. */
  availableStock?: number | null
  /** Unidades en pedidos abiertos, también sin control de inventario. */
  openOrderUnits?: number | null
}

export interface StockAvailability {
  managed: boolean
  sellable: number
  /** Controla inventario y no queda nada por vender. */
  soldOut: boolean
  inOrders: number
  tone: StatusTone
  label: string
  title: string
}

const positive = (value?: number | null): number => typeof value === 'number' && value > 0 ? value : 0

/** Disponibilidad de un producto en la venta: la misma regla para la tarjeta y la lista. */
export const stockAvailability = ({ manageStock, stock, reservedStock, availableStock, openOrderUnits }: StockAvailabilityInput): StockAvailability => {
  const managed = manageStock === true
  const onHand = stock ?? 0
  const committed = positive(reservedStock)
  // Lo que aún se puede vender: existencias − unidades apartadas (lo calcula el servidor).
  const sellable = typeof availableStock === 'number' ? Math.max(0, availableStock) : onHand
  // Estados distinguibles por texto, icono y tono (no solo color):
  // más apartado que existencias → inconsistente; nada vendible pero apartado → todo reservado.
  const inconsistent = committed > 0 && committed > onHand
  return {
    managed,
    sellable,
    soldOut: managed && sellable <= 0,
    // Sin control de inventario nada se reserva: lo enviado a mesas o dejado en espera llega aparte, contado de los pedidos.
    inOrders: managed ? committed : Math.trunc(positive(openOrderUnits)),
    tone: inconsistent ? 'review' : sellable > 0 ? 'success' : committed > 0 ? 'pending' : 'failed',
    // Texto completo; si no cabe, pasa a dos líneas (nunca "disp." ni puntos suspensivos).
    label: inconsistent
      ? 'Inventario inconsistente'
      : sellable > 0
        ? `${sellable} ${sellable === 1 ? 'disponible' : 'disponibles'}`
        : committed > 0 ? 'Todo reservado' : 'Agotado',
    title: committed > 0
      ? `${sellable} disponibles para vender · ${committed} apartadas (mesas y lista de espera) · ${onHand} en inventario`
      : `${sellable} disponibles para vender`
  }
}
