/** Presentation-only helpers for the recent-orders card. They never alter amounts or states. */
import type { OrderInboxItem } from './types'

/** Semantic icon for a payment method snapshot name. */
export function paymentMethodIcon (name: string): string {
  const value = name.toLocaleLowerCase('es').normalize('NFD').replace(/[̀-ͯ]/g, '')
  if (/efectivo|cash|contado/.test(value)) return 'IconBanknote'
  if (/tarjeta|card|debito|credito|datafono|visa|master/.test(value)) return 'IconCreditCard'
  if (/transfer|pse|nequi|daviplata|qr/.test(value)) return 'IconTransfer'
  return 'IconWallet'
}

/** Semantic icon for the sales channel label. */
export function channelIcon (label: string): string {
  return /online|web|domicilio|app/i.test(label) ? 'IconGlobe' : 'IconStore'
}

/** Normalizes text for local matching: lowercase, no diacritics, trimmed. */
function normalizeText (value: string): string {
  return value.toLocaleLowerCase('es').normalize('NFD').replace(/[̀-ͯ]/g, '').trim()
}

/**
 * Normalizes the search query like {@link normalizeText} and drops the leading `#` the card
 * shows before the sale code, so `#T-8` finds `T-8…`. Only the query is stripped, never the order fields.
 */
export function normalizeOrderQuery (value: string): string {
  return normalizeText(value).replace(/^#+\s*/, '')
}

/**
 * Matches a loaded order against a normalized query. Searches only fields the realtime
 * list already carries (reference, client, table, channel, status). It never reads amounts.
 * @param order - Loaded order.
 * @param query - Output of {@link normalizeOrderQuery}; an empty query matches everything.
 * @returns Whether the order matches.
 */
export function orderMatchesQuery (order: OrderInboxItem, query: string): boolean {
  if (query === '') return true
  const haystack = [
    order.pCodeRef,
    order.commercial?.client,
    order.commercial?.table,
    order.commercial?.orderType,
    order.statusOrder?.name,
    order.status
  ]
  return haystack.some(value => value != null && normalizeText(value).includes(query))
}
