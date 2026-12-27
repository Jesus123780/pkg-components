/**
 * Presentation contract for a sold product line.
 * Every amount is an exact decimal string in major currency units, already settled by the
 * backend. `null` means "not recorded"; `'0.00'` is a real zero. The component never
 * adds, subtracts or reallocates amounts.
 */
import type { FinancialLedgerRow, FinancialLedgerTag } from '../../molecules/FinancialLedger'

export type OrderProductVariant = 'compact' | 'default' | 'detailed' | 'dense'

export type OrderProductFinancialRow = FinancialLedgerRow & {
  /** Fiscal or accounting rows stay visible even when their amount is zero. */
  alwaysVisible?: boolean
}

export interface OrderProductFinancialGroup {
  id: 'original' | 'discounts' | 'taxes' | 'extras' | 'consolidation'
  title: string
  icon: 'IconBox' | 'IconTag' | 'IconInvoice' | 'IconPlus' | 'IconDollar'
  /** Real classifications of the group (e.g. courtesy, included tax). */
  tags?: readonly FinancialLedgerTag[]
  rows: readonly OrderProductFinancialRow[]
  note?: string
}

export interface OrderProductCalculationStep {
  key: string
  label: string
  value: string
  operator: '' | '+' | '−' | '='
}

/**
 * How the settled line amount was obtained. Steps are present only when the recorded amounts
 * reconcile exactly; the component never computes them.
 */
export interface OrderProductCalculation {
  steps: readonly OrderProductCalculationStep[]
}

export interface OrderProductFinancials {
  groups: readonly OrderProductFinancialGroup[]
  calculation?: OrderProductCalculation
  /** True when the recorded components do not add up to the recorded total. Surfaced, never hidden. */
  unreconciled?: boolean
}

export interface OrderProductChoiceGroup {
  id: string
  label: string
  /** Catalog identifier of the optional (group) itself, when known. */
  catalogOptionalId?: string | null
  choices: ReadonlyArray<{ id: string, label: string, /** Catalog identifier of the chosen option. */ catalogId?: string | null }>
}

export interface OrderProductExtra {
  id: string
  label: string
  quantity: number | null
  unitPrice?: string | null
  /** Amount before the extra's own discount, shown struck through when it differs from `net`. */
  gross?: string | null
  /** Settled amount of the extra. */
  net?: string | null
  /** Set when `net` is the recorded snapshot rather than a verified settlement. */
  recorded?: boolean
  /** Catalog identifier of the owning product, when the extra can be opened. */
  catalogProductId?: string | null
  /** Catalog identifier of the extra itself (the sold row has its own id). */
  catalogExtraId?: string | null
  /** Current catalog image of the extra, when it still exists. */
  image?: string | null
}

export interface OrderProductAdjustment {
  key: string
  label: string
  value: string
  effect: 'ADD' | 'SUBTRACT' | 'INFO'
  /** Discount percentage, shown as a badge. */
  percent?: number | null
  /** Tax rate (percentage points), formatted with the store's number format. */
  rate?: number | null
}

export interface OrderProductLine {
  id: string
  name: string
  /** SKU or product code. */
  reference?: string | null
  image?: string | null
  /** Catalog identifier of the sold product. */
  productId?: string | null
  /** `removed`: the historical record survives, the catalog entry does not. */
  catalog?: 'available' | 'removed' | 'unknown'
  /** Current state of the catalog original: 1 active, 0 disabled, -1 archived; null when gone or unknown. */
  catalogState?: number | null
  /** Description and barcode recorded when the product was sold. */
  description?: string | null
  barcode?: string | null
  quantity: number | null
  /** Unidad de medida (KILOGRAM, POUND…); sin ella solo se ve la cantidad. */
  measureUnit?: string | null
  /** Effective unit price recorded for the sale. */
  unitPrice?: string | null
  /** Catalog price recorded at sale time, when it differs from the effective one. */
  originalUnitPrice?: string | null
  /** Settled amount of the main product, excluding extras. */
  productTotal?: string | null
  /** Product amount before discounts, struck through when it differs from `productTotal`. */
  productOriginalTotal?: string | null
  /** Settled amount of the whole line, extras included. Absent when not verified. */
  lineTotal?: string | null
  /** False when only recorded gross values exist and no verified net breakdown is available. */
  verified: boolean
  courtesy?: boolean
  note?: string | null
  choiceGroups: readonly OrderProductChoiceGroup[]
  extras: readonly OrderProductExtra[]
  adjustments: readonly OrderProductAdjustment[]
  /** Grouped financial audit, revealed on demand. */
  financials?: OrderProductFinancials
}
