import React from 'react'

import { Icon } from '../../atoms/Icon'
import styles from './styles.module.css'

/** Sale referenced by a message, as found by the consumer. */
export type MessageNoticeSale =
  | { code: string, state: 'loading' }
  | { code: string, state: 'found', summary: string[] }
  | { code: string, state: 'missing', reason: string }

export interface MessageNotice {
  id: string
  /** Who wrote (name, or the number when there is no name). */
  sender: string
  /** Secondary line: the number when `sender` is a name. */
  detail?: string | null
  /** Text as received; shown as plain text. */
  text: string
  /** Time label already formatted by the consumer. */
  time: string
  sale?: MessageNoticeSale | null
}

export interface MessageNoticesProps {
  notices: MessageNotice[]
  onDismiss: (id: string) => void
  /** Without it the sale is summarized but cannot be opened. */
  onViewSale?: (code: string) => void
  /** Accessible name of the region. */
  label?: string
}

const SaleBlock = ({ sale, onViewSale }: { sale: MessageNoticeSale, onViewSale?: (code: string) => void }) => {
  if (sale.state === 'loading') {
    return <p className={styles.saleMuted} role='status'>Buscando la venta {sale.code}…</p>
  }
  if (sale.state === 'missing') {
    return <p className={styles.saleMuted}>{sale.reason}</p>
  }
  return (
    <div className={styles.sale}>
      <div className={styles.saleText}>
        <strong>Venta {sale.code}</strong>
        {sale.summary.map(line => <span key={line}>{line}</span>)}
      </div>
      {onViewSale && (
        <button type='button' className={styles.saleButton} onClick={() => { onViewSale(sale.code) }}>
          Ver venta
        </button>
      )}
    </div>
  )
}

/**
 * Stack of messages received on WhatsApp: who wrote, what, and the sale the
 * message mentions. The consumer decides how long each notice stays.
 */
export const MessageNotices = ({ notices, onDismiss, onViewSale, label = 'Mensajes de WhatsApp recibidos' }: MessageNoticesProps) => {
  if (notices.length === 0) return null
  return (
    <section className={styles.stack} aria-label={label} aria-live='polite'>
      {notices.map(notice => (
        <article key={notice.id} className={styles.card} aria-label={`Mensaje de ${notice.sender}`}>
          <header className={styles.header}>
            <span className={styles.avatar} aria-hidden='true'>
              <Icon icon='IconWhatsApp' size={18} color='currentColor' style={{ cursor: 'inherit' }} />
            </span>
            <div className={styles.who}>
              <strong className={styles.sender}>{notice.sender}</strong>
              <span className={styles.meta}>{notice.detail ? `${notice.detail} · ${notice.time}` : notice.time}</span>
            </div>
            <button type='button' className={styles.close} aria-label={`Cerrar mensaje de ${notice.sender}`} onClick={() => { onDismiss(notice.id) }}>
              <Icon icon='IconClose' size={14} color='currentColor' style={{ cursor: 'inherit' }} />
            </button>
          </header>
          <p className={styles.text}>{notice.text}</p>
          {notice.sale && <SaleBlock sale={notice.sale} onViewSale={onViewSale} />}
        </article>
      ))}
    </section>
  )
}
