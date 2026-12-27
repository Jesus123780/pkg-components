export type PendingOrderStatus =
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'

/** Línea del carrito guardado (mismos campos que el carrito del POS). */
export interface PendingOrderProduct {
  pId?: string | null
  pName?: string
  ProImage?: string | null
  ProQuantity?: number
  /** Total base de la línea (cantidad × precio, 0 si es cortesía). */
  ProPrice?: number
  unitPrice?: number
  /** Unidad de medida; la conservan las líneas agregadas con ella. */
  measureUnit?: string | null
  free?: boolean
  comment?: string | null
  dataExtra?: Array<{ exPid?: string, extraName?: string, quantity?: number, extraPrice?: number, newExtraPrice?: number }> | null
  dataOptional?: unknown
  [key: string]: unknown
}

export interface PendingOrderListItem {
  id: string
  ticket: string
  status: PendingOrderStatus
  products: PendingOrderProduct[]
  customer?: {
    name?: string
    document?: string
    phone?: string
  } | null
  reference?: string
  total: number
  /** Descuento global aplicado al carrito. */
  discountAmount?: number
  discountPercent?: number
  createdAt: string
  /** Versión en el servidor: detecta cambios de otro dispositivo mientras se edita. */
  version?: number
  syncStatus?: 'LOCAL' | 'SYNCED' | 'ERROR'
  /** En curso en otro dispositivo: no se puede retomar ni editar aquí. */
  lockedByOther?: boolean
}

export type PendingOrdersRealtimeStatus = 'idle' | 'connecting' | 'live' | 'reconnecting'

/** Cambios que el gestor puede guardar sobre una orden en espera. */
export interface PendingOrderEdit {
  reference?: string
  products?: PendingOrderProduct[]
  total?: number
  discountAmount?: number
}

export interface PendingOrdersManagerProps {
  show: boolean
  initialOrderId?: string | null
  onHide: () => void
  orders?: PendingOrderListItem[]
  pendingOrdersCount?: number
  totalStoredOrdersCount?: number
  hasCurrentCart?: boolean
  /** Primera carga (muestra skeletons). */
  loading?: boolean
  /** Unidades vendibles en vivo por producto (pId); limita las cantidades editables. */
  stockByProduct?: Readonly<Record<string, number>>
  canPersistPendingOrders?: boolean
  /** false cuando las órdenes viven en la base de datos (no hay "locales"). */
  canClearPendingOrders?: boolean
  /** Estado REAL del canal en tiempo real (WebSocket) con los demás dispositivos. */
  realtimeStatus?: PendingOrdersRealtimeStatus
  onResumePendingOrder?: (orderId: string, replaceCurrent?: boolean) => boolean | Promise<boolean>
  /** Se conserva por compatibilidad; la UI usa «Descartar orden» (cancelar, con traza). */
  onRemovePendingOrder?: (orderId: string) => boolean | Promise<boolean>
  onUpdatePendingOrder?: (orderId: string, changes: PendingOrderEdit) => unknown
  onUpdatePendingStatus?: (orderId: string, status: PendingOrderStatus) => unknown
  onClearPendingOrders?: () => boolean | Promise<boolean>
  onPersistPendingOrder?: (orderId: string) => Promise<boolean>
  searchPendingOrders?: (query: string) => PendingOrderListItem[]
}
