export type CommitmentLocationSource = 'TABLE' | 'WAITLIST'
export type CommitmentLocationAccess = 'ALLOWED' | 'DENIED'
export type CommitmentLocationReason = 'HANDLER' | 'CREATOR' | 'FULL_ACCESS' | 'OTHER_HANDLER' | 'UNKNOWN_HANDLER' | 'ANOMALY_REVIEW'
export type CommitmentLocationAnomaly = 'ORPHAN_RESERVATION' | 'CLOSED_TABLE_WITH_ACTIVE_RESERVATIONS' | 'COMPLETED_SALE_WITH_ACTIVE_RESERVATIONS' | 'INVALID_RESERVATION_REFERENCE' | 'UNKNOWN_OWNER'

export interface CommitmentLocation {
  key: string
  source: CommitmentLocationSource
  outstanding: number
  since: string
  access: CommitmentLocationAccess
  reason: CommitmentLocationReason
  anomaly?: CommitmentLocationAnomaly | null
  detail: {
    tableId: string | null
    tableName: string | null
    sessionId: string
    ticket: string | null
    customerName: string | null
    reference: string | null
    status: string | null
    createdAt?: string | null
    updatedAt?: string | null
    channel?: string | null
    handlers: Array<{ userId: string, name: string | null }>
  } | null
}

export interface CommitmentLocatorData {
  totalOutstanding: number
  deniedOutstanding: number
  viewerIsSuperAdmin: boolean
  viewerHasFullAccess?: boolean
  onHand?: number
  reserved?: number
  /** Apartadas por daño o vencimiento: ya restadas de `available`. */
  held?: number
  available?: number
  managed?: boolean
  inconsistent?: boolean
  entries: CommitmentLocation[]
}

export interface CommitmentsLocatorProps {
  show: boolean
  onHide: () => void
  productName?: string
  locator: CommitmentLocatorData | null
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  tableHref?: (tableId: string) => string
  onOpenPending?: (orderId: string) => void
  now?: number
  onReleaseAnomalies?: (dryRun: boolean) => Promise<{ success: boolean, message: string, released: number, origins: unknown[] }>
  /** Optional: only true when the caller has confirmed a live subscription. */
  liveConnected?: boolean
  /** Optional: server/client timestamp of last successful data fetch, ISO 8601. */
  lastUpdatedAt?: string | null
}
