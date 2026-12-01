export type CommitmentLocationSource = 'TABLE' | 'WAITLIST'
export type CommitmentLocationAccess = 'ALLOWED' | 'DENIED'
export type CommitmentLocationReason = 'HANDLER' | 'CREATOR' | 'FULL_ACCESS' | 'OTHER_HANDLER' | 'UNKNOWN_HANDLER' | 'ANOMALY_REVIEW'
export type CommitmentLocationAnomaly =
  | 'ORPHAN_RESERVATION'
  | 'CLOSED_TABLE_WITH_ACTIVE_RESERVATIONS'
  | 'COMPLETED_SALE_WITH_ACTIVE_RESERVATIONS'
  | 'INVALID_RESERVATION_REFERENCE'
  | 'UNKNOWN_OWNER'

export interface CommitmentLocation {
  key: string
  source: CommitmentLocationSource
  outstanding: number
  since: string
  access: CommitmentLocationAccess
  reason: CommitmentLocationReason
  /** Reservation without a live origin (administrative review). */
  anomaly?: CommitmentLocationAnomaly | null
  detail: {
    tableId: string | null
    tableName: string | null
    sessionId: string
    ticket: string | null
    customerName: string | null
    reference: string | null
    status: string | null
    handlers: Array<{ userId: string, name: string | null }>
  } | null
}

export interface CommitmentLocatorData {
  totalOutstanding: number
  deniedOutstanding: number
  viewerIsSuperAdmin: boolean
  /** Full scope on tabs and waitlist (owner or read_all on both). */
  viewerHasFullAccess?: boolean
  /** Physical / committed / onHand − reserved (not clamped) of the unit. */
  onHand?: number
  reserved?: number
  available?: number
  managed?: boolean
  inconsistent?: boolean
  entries: CommitmentLocation[]
}

export interface CommitmentsLocatorProps {
  show: boolean
  onHide: () => void
  productName?: string
  /** Server answer (access already decided there). */
  locator: CommitmentLocatorData | null
  loading?: boolean
  /** Human message when the request failed. */
  error?: string | null
  onRetry?: () => void
  /** Link to the floor with the table selected. */
  tableHref?: (tableId: string) => string
  /** Opens the POS waitlist. */
  onOpenPending?: () => void
  /** Reference time (tests). */
  now?: number
  /**
   * Administrative release of anomalous reservations (full scope only). dryRun=true previews.
   * Without it the action is not shown.
   */
  onReleaseAnomalies?: (dryRun: boolean) => Promise<{ success: boolean, message: string, released: number, origins: unknown[] }>
}
