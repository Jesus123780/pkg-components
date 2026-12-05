/**
 * Presentation contract for selecting what to refund from a sale.
 * Every quantity and amount is settled by the backend; the component only clamps the
 * selection to the received `remainingQuantity` and never derives refundable amounts.
 */
import type { OrderProductActions, OrderProductLine } from '../OrderProductDetail'

/** Why a sold line cannot be refunded right now. */
export type RefundLineBlockReason = 'NO_REMAINING' | 'PENDING_REFUND' | 'UNMATCHED_LINE' | 'NOT_REFUNDABLE'

/** Refund state of one sold line, keyed by its shopping cart id. */
export interface RefundLineState {
  shoppingCartId: string
  soldQuantity: number
  /** Units already refunded by completed refunds. */
  returnedQuantity: number
  /** Units held by refund requests not yet completed. */
  pendingQuantity: number
  /** Units that can still be refunded. Upper bound of the selector. */
  remainingQuantity: number
  /** Refundable amount in minor units (cents) as an integer string. Not shown when absent or malformed. */
  refundableMinor?: string | null
  /** Backend decision that blocks the line. `NO_REMAINING` is also inferred when `remainingQuantity <= 0`. */
  blockedReason?: RefundLineBlockReason | null
  /** Backend explanation that replaces the default text for `blockedReason`. */
  blockedMessage?: string | null
  /**
   * Disposition values (`RefundDispositionOption.value`) that cannot be chosen for this line, e.g.
   * back to stock when the product has no inventory. They stay listed but disabled.
   */
  disabledDispositions?: readonly string[]
  /** Visible explanation next to the disposition selector (e.g. why an option is disabled). */
  dispositionHint?: string | null
}

/** One choice of what happens to the refunded goods (e.g. back to stock, waste). */
export interface RefundDispositionOption {
  value: string
  label: string
}

/** Optional per-line disposition selector. */
export interface RefundDispositions {
  /** Selected disposition per shopping cart id. Missing means "not chosen yet". */
  value: Readonly<Record<string, string>>
  options: readonly RefundDispositionOption[]
  onChange: (shoppingCartId: string, value: string) => void
}

/**
 * `SELECTED`: the operator picks quantities per line.
 * `FULL_REMAINING`: the whole remaining quantity is refunded; quantities are read-only.
 */
export type RefundSelectionMode = 'SELECTED' | 'FULL_REMAINING'

export interface RefundProductListProps extends OrderProductActions {
  /** Sold lines. `id` must be the shopping cart id used as key in `lines`. */
  products: readonly OrderProductLine[]
  lines: Readonly<Record<string, RefundLineState>>
  /** Selected quantity per shopping cart id. Missing means 0. Shown as received, also in `FULL_REMAINING`. */
  selection: Readonly<Record<string, number>>
  /** Receives an integer already clamped to `[0, remainingQuantity]`. */
  onChangeQuantity: (shoppingCartId: string, quantity: number) => void
  mode: RefundSelectionMode
  dispositions?: RefundDispositions
  currency?: string
  /** Disables every control (e.g. while submitting). Lines are not marked as blocked. */
  disabled?: boolean
  emptyMessage?: string
  /** Density of the composed product lines. */
  variant?: 'default' | 'detailed' | 'dense'
}
