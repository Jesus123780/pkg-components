import type { StatusTone } from '../../atoms/StatusTag'
import type { OrderProductOptionRef } from '../OrderProductDetail/OrderProductDetail'
import type { OrderProductLine } from '../OrderProductDetail/types'

export interface OrderStatusMetadata {
  idStatus?: string
  name?: string
  description?: string
  backgroundColor?: string
  color?: string
  priority?: number
  state?: number
}

export interface OrderPaymentContext {
  id: string
  sessionId: string
  registerId?: string | null
  registerName?: string | null
  sessionOpenedAt?: string | null
  actorId?: string | null
  actorName?: string | null
  actorEmployeeName?: string | null
  actorRole?: 'EMPLOYEE' | 'SUPERADMIN' | null
  actorEmployeeId?: string | null
  direction: string
  status: string
  methodNameSnapshot: string
  amountAppliedMinor: string
}

type OrderOperator = Pick<OrderPaymentContext, 'id' | 'actorRole' | 'actorEmployeeId' | 'actorEmployeeName'>

export interface OrderAdministrativeDetail {
  operators: readonly OrderOperator[]
  attendant: { employeeId?: string | null, name?: string | null, role?: 'EMPLOYEE' | 'SUPERADMIN' | null } | null
}

/** Amounts are historical decimal strings in major currency units. */
export interface OrderCommercialSummary {
  currency?: string
  total?: string | null
  discount?: string | null
  taxIncluded?: string | null
  taxAdded?: string | null
  productCount?: number | null
  units?: number | null
  client?: string | null
  orderType?: string | null
  table?: string | null
  paymentState?: string | null
  /** A correction replaced this sale: its full refund is internal, not a customer refund. */
  corrected?: boolean
  refundPending?: boolean
  refundStatus?: string | null
  confirmedRefund?: string | null
  pendingRefund?: string | null
  cancelledRefund?: string | null
  returnedUnits?: number | null
  refundVerified?: boolean | null
  cancelledRefundCount?: number | null
  note?: string | null
}

export interface OrderFinancialRow {
  key: string
  label: string
  value: string
  unit: 'MONEY' | 'PERCENT' | 'TEXT'
  effect: 'ADD' | 'SUBTRACT' | 'INFO' | 'TOTAL'
}

export interface OrderFinancialDetail {
  rows: readonly OrderFinancialRow[]
  calculationRows: readonly OrderFinancialRow[]
  warnings: readonly string[]
  verified: boolean
  roundingMessage?: string | null
}

/** A sold line. The same contract feeds the order detail page and the recent-orders cards. */
export type OrderCommercialProduct = OrderProductLine

export interface OrderCommercialDetail {
  summary: OrderCommercialSummary
  financial?: OrderFinancialDetail
  products: readonly OrderCommercialProduct[]
}

export interface OrderInboxItem {
  cashPaymentEvidence?: readonly OrderPaymentContext[] | null
  commercial?: OrderCommercialSummary
  id?: string
  idStore?: string
  pCodeRef: string
  createdAt?: string
  updatedAt?: string
  pDatCre?: string
  receivedAt?: string
  status?: string
  statusOrder?: OrderStatusMetadata | null
  syncState?: 'loading' | 'synced' | 'error'
  view?: boolean
}

export interface OrdersProps {
  isOpen?: boolean
  deliveryTimeMinutes?: number | null
  orders?: readonly OrderInboxItem[]
  statusTypes?: readonly OrderStatusMetadata[] | null
  handleSetIsOpenOrder?: (value?: boolean) => void
  handleViewOrder?: (pCodeRef: string) => void
  onViewSession?: (sessionId: string, registerId?: string | null) => void
  onViewEmployee?: (employeeId: string) => void
  /** Opens a sold product in the catalog. */
  onViewProduct?: (productId: string, product: OrderProductLine) => void
  /** Opens the product that owns an extra, to manage that extra. */
  /** Opens the catalog entry of a chosen option (e.g. «De tomar: Cocacoa»). */
  onViewOption?: (productId: string, option: OrderProductOptionRef) => void
  onViewExtra?: (productId: string, extraId: string | null, extra: { label: string, quantity: number | null, unitPrice?: string | null, image?: string | null }) => void
  linkedOwnerIds?: readonly string[]
  onViewFinancialHistory?: (reference: string) => void
  /** Abre Ventas para consultar otras fechas. Sin esta función el usuario no tiene acceso y no se muestra el enlace. */
  onViewSales?: () => void
  loadOrderDetails?: (reference: string, version: string) => Promise<OrderCommercialDetail>
  loadOrderOperators?: (reference: string) => Promise<readonly OrderOperator[]>
  loadOrderAdministrative?: (reference: string) => Promise<OrderAdministrativeDetail>
  onRefresh?: () => void | Promise<void>
  onRetryOrder?: (pCodeRef: string) => void | Promise<void>
  zIndex?: number
}

export const PAYMENT_STATES: Record<string, { label: string, tone: StatusTone }> = {
  UNPAID: { label: 'Sin pagar', tone: 'pending' },
  CANCELLED: { label: 'Cancelada sin cobro', tone: 'failed' },
  PAID: { label: 'Pagada', tone: 'success' },
  PARTIALLY_REFUNDED: { label: 'Devolución parcial', tone: 'refunded' },
  FULLY_REFUNDED: { label: 'Devolución total', tone: 'refunded' },
  REFUND_PENDING: { label: 'Reembolso pendiente', tone: 'pending' }
}
