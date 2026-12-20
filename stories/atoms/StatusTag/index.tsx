import React from 'react'

import { Icon } from '../Icon'
import styles from './styles.module.css'

/**
 * Semantic tone of a status. Pick by meaning, not by color:
 * - pending:   waiting for someone/something (pendiente, por confirmar, borrador abierto)
 * - progress:  being worked on (en preparación, en curso, caja abierta)
 * - submitted: sent / handed off (enviado, en camino, facturado)
 * - review:    needs attention or review (en revisión, inactivo, stock bajo)
 * - success:   done / healthy (activo, pagado, entregado, completado)
 * - failed:    error / rejected / cancelled (anulado, rechazado, fallido)
 * - expired:   no longer in play (archivado, vencido, cerrado, eliminado)
 * - refunded:  money returned to the customer (devolución total o parcial confirmada)
 */
export type StatusTone =
  | 'pending'
  | 'progress'
  | 'submitted'
  | 'review'
  | 'success'
  | 'failed'
  | 'expired'
  | 'refunded'

export type StatusTagSize = 'sm' | 'md'

export interface StatusTagProps {
  tone: StatusTone
  label: React.ReactNode
  size?: StatusTagSize
  /** Hide the leading icon (e.g. very dense tables). */
  hideIcon?: boolean
  /** Optional catalog icon for a domain-specific status. The tone still controls both colors. */
  icon?: string
  /** Accessible text when `label` is not plain text. */
  title?: string
  className?: string
  /** Configured text/icon color (e.g. saved in the database). Ignored unless it is a plain CSS color. */
  color?: string | null
  /** Configured background color. Ignored unless it is a plain CSS color. */
  backgroundColor?: string | null
}

const ICON_PATHS: Record<StatusTone, React.ReactNode> = {
  pending: (
    <>
      <path d='M12 9v4' />
      <path d='M10.363 3.591l-8.106 13.534a1.914 1.914 0 0 0 1.636 2.871h16.214a1.914 1.914 0 0 0 1.636 -2.87l-8.106 -13.536a1.914 1.914 0 0 0 -3.274 0z' />
      <path d='M12 16h.01' />
    </>
  ),
  progress: (
    <>
      <path d='M3 17l6 -6l4 4l8 -8' />
      <path d='M14 7l7 0l0 7' />
    </>
  ),
  submitted: (
    <>
      <path d='M10 14l11 -11' />
      <path d='M21 3l-6.5 18a.55 .55 0 0 1 -1 0l-3.5 -7l-7 -3.5a.55 .55 0 0 1 0 -1l18 -6.5' />
    </>
  ),
  review: <path d='M12 3a9 9 0 1 0 9 9' />,
  success: (
    <>
      <path d='M5 7.2a2.2 2.2 0 0 1 2.2 -2.2h1a2.2 2.2 0 0 0 1.55 -.64l.7 -.7a2.2 2.2 0 0 1 3.12 0l.7 .7c.412 .41 .97 .64 1.55 .64h1a2.2 2.2 0 0 1 2.2 2.2v1c0 .58 .23 1.138 .64 1.55l.7 .7a2.2 2.2 0 0 1 0 3.12l-.7 .7a2.2 2.2 0 0 0 -.64 1.55v1a2.2 2.2 0 0 1 -2.2 2.2h-1a2.2 2.2 0 0 0 -1.55 .64l-.7 .7a2.2 2.2 0 0 1 -3.12 0l-.7 -.7a2.2 2.2 0 0 0 -1.55 -.64h-1a2.2 2.2 0 0 1 -2.2 -2.2v-1a2.2 2.2 0 0 0 -.64 -1.55l-.7 -.7a2.2 2.2 0 0 1 0 -3.12l.7 -.7a2.2 2.2 0 0 0 .64 -1.55v-1' />
      <path d='M9 12l2 2l4 -4' />
    </>
  ),
  failed: (
    <>
      <path d='M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0' />
      <path d='M10 10l4 4m0 -4l-4 4' />
    </>
  ),
  expired: (
    <>
      <path d='M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0' />
      <path d='M12 7v5l3 3' />
    </>
  ),
  refunded: (
    <>
      <path d='M9 14l-4 -4l4 -4' />
      <path d='M5 10h11a4 4 0 1 1 0 8h-1' />
    </>
  )
}

/**
 * Standard status indicator for the whole app (products, categories, sales,
 * cash, employees…). Map each domain state to a {@link StatusTone} once, next
 * to the domain, and render it with this component.
 */
const SAFE_COLOR = /^(#[0-9a-f]{3,8}|(rgb|hsl)a?\([\d\s.,%/-]+\)|var\(--[\w-]+\))$/i

/** Accepts only plain CSS colors so stored values can never inject other declarations. */
export const safeStatusColor = (value?: string | null): string | undefined => {
  const color = value?.trim()
  return color != null && SAFE_COLOR.test(color) ? color : undefined
}

export const StatusTag: React.FC<StatusTagProps> = ({
  tone,
  label,
  size = 'md',
  hideIcon = false,
  icon,
  title,
  className,
  color,
  backgroundColor
}) => {
  const fg = safeStatusColor(color)
  const bg = safeStatusColor(backgroundColor)
  const custom: React.CSSProperties & { '--status-fg'?: string, '--status-bg'?: string } = {}
  if (fg !== undefined) custom['--status-fg'] = fg
  if (bg !== undefined) custom['--status-bg'] = bg
  const iconSize = size === 'sm' ? 13 : 16

  return (
    <span
      className={[styles.tag, styles[tone], styles[size], className].filter(Boolean).join(' ')}
      data-tone={tone}
      title={title}
      style={custom}
    >
      {!hideIcon && (icon != null && icon !== ''
        ? (
        <span aria-hidden='true' className={styles.icon}>
          <Icon color='currentColor' icon={icon} size={iconSize} style={{ cursor: 'inherit' }} />
        </span>
          )
        : (
        <svg
          className={styles.icon}
          width={iconSize}
          height={iconSize}
          viewBox='0 0 24 24'
          fill='none'
          stroke='currentColor'
          strokeWidth='2'
          strokeLinecap='round'
          strokeLinejoin='round'
          aria-hidden='true'
          focusable='false'
        >
          {ICON_PATHS[tone]}
        </svg>
          ))}
      <span className={styles.label}>{label}</span>
    </span>
  )
}
