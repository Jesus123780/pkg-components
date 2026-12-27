/**
 * Money context of a table tab for the cashier: what each line is made of
 * (base, extras, catalog discount) and what the whole tab adds up to. Taxes come resolved
 * from outside (`SessionTaxesView`, same rule as the POS): this module does not compute them.
 * Amounts are decimal strings from the API; math runs in integer cents.
 */

export interface SessionProductView {
  pId: string
  pName?: string | null
  pCode?: string | null
  ProBarCode?: string | null
  ProImage?: string | null
  /** Current catalog price. */
  ProPrice?: number | string | null
  /** Price before the discount (struck-through); NOT a percentage. */
  ProDescuento?: number | string | null
  ProDescription?: string | null
  ProOutstanding?: number | null
  /** Unidad de medida del catálogo; opcional. */
  measureUnit?: string | null
  pState?: number | null
  getOneTags?: { nameTag?: string | null } | null
}

/** Tax of one tab line, resolved by the tax engine (pkg-hook `tableSessionTaxes`). */
export interface LineTaxView {
  code: string
  /** Short label: "IVA 19%", "INC 8%". */
  label: string
  rate: number
  /** true = already in the price (informative); false = added when charging. */
  included: boolean
  base: number
  amount: number
}

/** Taxes of a tab: per line (by itemId), totals by rate and what will be charged. */
export interface SessionTaxesView {
  lines: Record<string, LineTaxView | null>
  totals: {
    included: number
    added: number
    byCode: LineTaxView[]
  }
  /** Pending + excluded taxes; null when unknown. */
  chargeTotal: number | null
}

/** Price note of a line tax ("IVA 19% incl." / "+ INC 8%"); null when the line carries no tax amount (e.g. $0 lines). */
export const lineTaxNote = (tax?: LineTaxView | null): string | null => {
  if (tax === null || tax === undefined || !(tax.amount > 0)) { return null }

  return tax.included ? `${tax.label} incl.` : `+ ${tax.label}`
}

/** Amount the charge button collects: pending plus the taxes the POS adds. */
export const chargeAmount = (pending: string, taxes?: SessionTaxesView | null): number => (
  taxes !== null && taxes !== undefined && taxes.totals.added > 0 && taxes.chargeTotal !== null ? taxes.chargeTotal : Number(pending)
)

export interface FinanceLine {
  quantity: number
  unitPrice: string
  lineTotal: string
  status: 'ACTIVE' | 'VOID'
  extras: Array<{ quantity: number, unitPrice?: string | null }>
  comment?: string | null
  product?: SessionProductView | null
}

const cents = (value: unknown): number => {
  const number = Number(value)

  return Number.isFinite(number) ? Math.round(number * 100) : 0
}
const fromCents = (value: number): number => value / 100

export interface LineFinance {
  /** unit × quantity. */
  base: number
  extras: number
  total: number
  /** Catalog discount saved by the customer on this line (0 when none). */
  savings: number
  /** Discount percentage over the "before" price, rounded; null when none. */
  discountPercent: number | null
  before: number | null
  /** Current catalog price when it differs from what the tab charges. */
  catalogPrice: number | null
}

/** Breakdown of one tab line. */
export const lineFinance = (line: FinanceLine): LineFinance => {
  const unit = cents(line.unitPrice)
  const base = unit * line.quantity
  const extras = line.extras.reduce((sum, extra) => sum + cents(extra.unitPrice) * extra.quantity, 0)
  const product = line.product ?? null
  const beforeUnit = cents(product?.ProDescuento)
  const catalogUnit = product?.ProPrice === null || product?.ProPrice === undefined ? null : cents(product.ProPrice)
  // The discount is today's catalog data: it only explains the charged (snapshot) price when the
  // catalog still sells at that same price; otherwise it may not have existed when it was added.
  const hasDiscount = unit > 0 && catalogUnit === unit && beforeUnit > unit

  return {
    base: fromCents(base),
    extras: fromCents(extras),
    total: fromCents(cents(line.lineTotal)),
    savings: hasDiscount ? fromCents((beforeUnit - unit) * line.quantity) : 0,
    discountPercent: hasDiscount ? Math.round((1 - unit / beforeUnit) * 100) : null,
    before: hasDiscount ? fromCents(beforeUnit) : null,
    catalogPrice: catalogUnit !== null && catalogUnit !== unit ? fromCents(catalogUnit) : null
  }
}

export interface SessionFinance {
  products: number
  extras: number
  savings: number
  /** Active lines, units and lines with a note for the kitchen/cashier. */
  lines: number
  units: number
  comments: number
  voidedLines: number
  voidedAmount: number
  /** What the tab would change by at today's catalog prices (+ more expensive, − cheaper). */
  repriceDelta: number
  /** Lines whose product is inactive/archived in the catalog. */
  inactive: number
  /** Lines without catalog data (product deleted or query failed); only counted when catalogAvailable. */
  missing: number
  /**
   * Some active line brings catalog data. When none does, a null product may just be a role without
   * catalog permission, so missing data is not flagged (lines nor summary use this same value).
   */
  catalogAvailable: boolean
}

/** Product present in the catalog with a state other than active (inactive or archived). */
export const isInactive = (product?: SessionProductView | null): boolean => product?.pState !== undefined && product?.pState !== null && product.pState !== 1

/** Totals of a tab's ACTIVE lines (voided ones only counted apart). */
export const sessionFinance = (lines: readonly FinanceLine[]): SessionFinance => {
  const result: SessionFinance = { products: 0, extras: 0, savings: 0, lines: 0, units: 0, comments: 0, voidedLines: 0, voidedAmount: 0, repriceDelta: 0, inactive: 0, missing: 0, catalogAvailable: lines.some(line => line.status === 'ACTIVE' && line.product !== null && line.product !== undefined) }
  let products = 0; let extras = 0; let savings = 0; let voided = 0; let delta = 0
  for (const line of lines) {
    if (line.status === 'VOID') {
      result.voidedLines += 1
      voided += cents(line.lineTotal)
      continue
    }
    const finance = lineFinance(line)
    products += cents(finance.base)
    extras += cents(finance.extras)
    savings += cents(finance.savings)
    if (finance.catalogPrice !== null) { delta += (cents(finance.catalogPrice) - cents(line.unitPrice)) * line.quantity }
    if (line.product === null) { if (result.catalogAvailable) { result.missing += 1 } } else if (isInactive(line.product)) { result.inactive += 1 }
    result.lines += 1
    result.units += line.quantity
    if ((line.comment ?? '').trim() !== '') { result.comments += 1 }
  }

  return {
    ...result,
    products: fromCents(products),
    extras: fromCents(extras),
    savings: fromCents(savings),
    voidedAmount: fromCents(voided),
    repriceDelta: fromCents(delta)
  }
}

/** Pending amount split evenly among the guests (null without guests). */
export const perGuest = (pending: string, guests?: number | null): number | null => {
  const count = Number(guests)
  if (!Number.isFinite(count) || count < 1) { return null }

  return fromCents(Math.ceil(cents(pending) / count))
}

/** Text of a line search: name, codes, category, tag, note, extras. */
export const lineSearchText = (line: Omit<FinanceLine, 'extras'> & { productName: string, productCategory?: string | null, extras: Array<{ name?: string, quantity: number }> }): string => [
  line.productName,
  line.product?.pCode,
  line.product?.ProBarCode,
  line.productCategory,
  line.product?.getOneTags?.nameTag,
  line.comment,
  ...line.extras.map(extra => extra.name)
].filter(Boolean).join(' ').toLocaleLowerCase('es')
