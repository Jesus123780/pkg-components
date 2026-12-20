'use client'

import { getDateFormatter } from '../../../hooks/useDateFormatter'
import Link from 'next/link'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { AchievementBadge } from '../../atoms/AchievementBadge'
import { GLYPHS } from '../../atoms/AchievementBadge/glyphs'
import styles from './styles.module.css'

/* Presentational types: structurally compatible with npm-pkg-hook RewardsProfile. */
export interface ProgressionLevel { code: string, name: string, minXp: string, color: string, icon: string, requiresNames: string[], unlocks: string[], state: string }
export interface ProgressionAchievement {
  code: string; name: string; description: string; category: string; icon: string; color: string; shape: string; rarity: string
  xp: number; state: string; draftReason: string | null; progress: string | null; target: string | null; unit: string | null; earnedAt: string | null
  /** false: earned medal kept as history after its facts changed (e.g. a refund). */
  backed?: boolean | null
}
export interface ProgressionFeature {
  key: string; name: string; description: string; icon: string; state: string; lockedTitle: string; lockedDescription: string; actionLabel: string; actionHref: string; unlockedByName: string
  /** End of the grace period (GRACE_PERIOD), ISO. */
  graceEndsAt?: string | null
}

/** States in which the merchant can use the feature. The backend enforces it regardless of this. */
export const USABLE_FEATURE_STATES: ReadonlySet<string> = new Set(['UNLOCKED', 'NOT_GATED', 'PROVISIONAL', 'GRACE_PERIOD'])
export const isFeatureUsable = (state: string): boolean => USABLE_FEATURE_STATES.has(state)

/**
 * Unambiguous deadline in the store's timezone and language (regional settings):
 * "lunes 7 de diciembre a las 7:31 a. m." (no d/m vs m/d doubt). The name stays for compatibility.
 */
export const bogotaDate = (iso: string): string => {
  const { formatDateIntl } = getDateFormatter()
  const day = formatDateIntl(iso, { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '')
  const time = formatDateIntl(iso, { hour: 'numeric', minute: '2-digit' })
  return day !== '' ? `${day} a las ${time}` : ''
}

/** Short, non-accusatory status of a feature for lists and tooltips. */
export function featureStatusText (f: Pick<ProgressionFeature, 'state' | 'unlockedByName' | 'graceEndsAt'>): string {
  switch (f.state) {
    case 'UNLOCKED': case 'NOT_GATED': return 'Desbloqueada'
    case 'PROVISIONAL': return 'Disponible · se consolida con tus próximas ventas'
    case 'GRACE_PERIOD': return f.graceEndsAt ? `Disponible hasta ${bogotaDate(f.graceEndsAt)} · registra una venta para mantenerlo` : 'Disponible por ahora · registra una venta para mantenerlo'
    case 'RESTRICTED': return 'En pausa · se reactiva con tu próxima venta'
    case 'REVOKED': return 'Suspendida'
    case 'EXPIRED': return 'Expirada'
    default: return `Se desbloquea con: ${f.unlockedByName}`
  }
}

const Glyph = ({ name, size = 20 }: { name: string, size?: number }) => (
  <svg className={styles.glyph} width={size} height={size} viewBox='0 0 24 24' aria-hidden='true'><path d={GLYPHS[name] ?? GLYPHS.star} /></svg>
)

const ratio = (progress: string | null, target: string | null): number => {
  const p = Number(progress ?? 0); const t = Number(target ?? 0)
  return t > 0 ? Math.max(0, Math.min(1, p / t)) : 0
}

export function Meter ({ value, label, color }: { value: number, label: string, color?: string }) {
  const percent = Math.round(value * 100)
  return (
    <div className={styles.meter} role='progressbar' aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} style={{ ['--meter-color' as string]: color }}>
      <span style={{ inlineSize: `${percent}%` }} />
    </div>
  )
}

/**
 * Compact level indicator for the app header: current level, XP and distance to the next one.
 * `attention` flags a benefit whose backing changed (grace period or paused) without blaming.
 * Numbers arrive already formatted; the link opens the full progression screen.
 */
export function MerchantLevelChip ({ level, xp, next, remainingXp, progress, attention = null, href = '/rewards', compact = false }: {
  level: Pick<ProgressionLevel, 'name' | 'color' | 'icon'>
  xp: string
  next: Pick<ProgressionLevel, 'name'> | null
  remainingXp: string | null
  /** 0..1 */
  progress: number
  attention?: 'GRACE_PERIOD' | 'RESTRICTED' | 'XP_PAUSED' | null
  href?: string
  compact?: boolean
}) {
  const distance = next && remainingXp ? `faltan ${remainingXp} XP para ${next.name}` : 'nivel máximo'
  const notice = attention === 'GRACE_PERIOD' ? ' · un beneficio está en período de gracia' : attention === 'RESTRICTED' ? ' · un beneficio está en pausa' : attention === 'XP_PAUSED' ? ' · tienes XP en pausa hasta tu próxima venta' : ''
  return (
    <Link href={href} className={styles.levelChip} data-compact={compact || undefined} style={{ ['--level-color' as string]: level.color }}
      aria-label={`Nivel ${level.name}, ${xp} XP, ${distance}${notice}. Ver mi progreso`} title={`${level.name} · ${xp} XP · ${distance}`}>
      <span className={styles.levelChipIcon} aria-hidden='true'><Glyph name={level.icon} size={16} /></span>
      <span className={styles.levelChipText} aria-hidden='true'>
        <strong>{level.name}</strong>
        {!compact && <small>{xp} XP</small>}
      </span>
      {!compact && <span className={styles.levelChipMeter} aria-hidden='true'><span style={{ inlineSize: `${Math.round(Math.max(0, Math.min(1, progress)) * 100)}%` }} /></span>}
      {attention && <span className={styles.levelChipDot} data-attention={attention} aria-hidden='true' />}
    </Link>
  )
}

/** Current level, XP and distance to the next level. Numbers arrive already formatted. */
export function MerchantLevelCard ({ level, next, xp, remainingXp, progress, missingRequirements, stats, highest, pausedXp }: {
  level: ProgressionLevel
  next: ProgressionLevel | null
  xp: string
  remainingXp: string | null
  /** 0..1 */
  progress: number
  missingRequirements: string[]
  stats?: Array<{ label: string, value: ReactNode, icon: string }>
  /** Highest level ever reached, shown when it is above the current one (history is kept). */
  highest?: Pick<ProgressionLevel, 'name'> | null
  /** Formatted XP of medals whose facts changed (e.g. refunded sale); counts again with the next sale. */
  pausedXp?: string | null
}) {
  const titleId = useId()
  return (
    <section className={styles.levelCard} aria-labelledby={titleId} style={{ ['--level-color' as string]: level.color }}>
      <div className={styles.levelMain}>
        <span className={styles.levelEmblem} aria-hidden='true'><Glyph name={level.icon} size={34} /></span>
        <div className={styles.levelText}>
          <span className={styles.overline}>Tu nivel actual</span>
          <h2 id={titleId}>{level.name}</h2>
          <span className={styles.xp}><strong>{xp}</strong> XP</span>
        </div>
      </div>
      {(pausedXp || (highest && highest.name !== level.name)) && (
        <p className={styles.levelHistory} role='status'>
          <Glyph name='medal' size={16} />
          <span>
            Conservas tu logro histórico{highest && highest.name !== level.name ? <>: alcanzaste <strong>{highest.name}</strong></> : null}.
            {pausedXp ? <> {pausedXp} XP están en pausa porque tus ventas efectivas cambiaron; vuelven a contar con tu próxima venta.</> : null}
          </span>
        </p>
      )}
      <div className={styles.levelProgress}>
        {next
          ? <>
            <div className={styles.progressHead}><span>Próximo nivel: <strong>{next.name}</strong></span><span>{remainingXp === '0' ? 'XP completa' : `Faltan ${remainingXp} XP`}</span></div>
            <Meter value={progress} label={`Progreso hacia ${next.name}`} color={level.color} />
            {missingRequirements.length > 0 && <p className={styles.hint}>Para subir a {next.name} completa: {missingRequirements.join(', ')}.</p>}
          </>
          : <p className={styles.hint}>Alcanzaste el nivel máximo del programa.</p>}
      </div>
      {stats && stats.length > 0 && (
        <dl className={styles.stats}>
          {stats.map(s => <div key={s.label}><dt><Glyph name={s.icon} size={16} />{s.label}</dt><dd>{s.value}</dd></div>)}
        </dl>
      )}
    </section>
  )
}

export function ProgressionPanel ({ title, description, action, children }: { title: string, description?: string, action?: ReactNode, children: ReactNode }) {
  const titleId = useId()
  return (
    <section className={styles.panel} aria-labelledby={titleId}>
      <header className={styles.panelHead}>
        <div><h2 id={titleId}>{title}</h2>{description && <p>{description}</p>}</div>
        {action}
      </header>
      {children}
    </section>
  )
}

const STATE_TEXT: Record<string, string> = {
  EARNED: 'Obtenida',
  PENDING_VALIDATION: 'Validando',
  IN_PROGRESS: 'En progreso',
  AVAILABLE: 'Disponible',
  LOCKED: 'Bloqueada',
  REVOKED: 'Revocada',
  EXPIRED: 'Expirada',
  DRAFT: 'Próximamente'
}

/** Medal collection grid. Selecting a medal is delegated to the container (detail dialog). */
export function AchievementGallery ({ achievements, onSelect, formatProgress }: {
  achievements: ProgressionAchievement[]
  onSelect?: (code: string) => void
  formatProgress?: (a: ProgressionAchievement) => string
}) {
  return (
    <ul className={styles.gallery}>
      {achievements.map(a => {
        const value = ratio(a.progress, a.target)
        const body = (
          <>
            <AchievementBadge name={a.name} icon={a.icon} color={a.color} shape={a.shape} state={a.state} rarity={a.rarity} progress={value} size={72} decorative />
            <strong>{a.name}</strong>
            <span className={styles.medalState} data-state={a.state}>{STATE_TEXT[a.state] ?? a.state}</span>
            {a.state === 'IN_PROGRESS' && a.target && <span className={styles.medalProgress}>{formatProgress ? formatProgress(a) : `${a.progress} / ${a.target}`}</span>}
            {a.state === 'EARNED' && a.backed === false && <span className={styles.medalHistory}>Conservas tu logro histórico</span>}
          </>
        )
        return (
          <li key={a.code} className={styles.medal} data-state={a.state}>
            {onSelect
              ? <button type='button' onClick={() => onSelect(a.code)} aria-label={`${a.name}: ${STATE_TEXT[a.state] ?? a.state}. ${a.description}`}>{body}</button>
              : <div aria-label={`${a.name}: ${STATE_TEXT[a.state] ?? a.state}`}>{body}</div>}
          </li>
        )
      })}
    </ul>
  )
}

/** "Continúa avanzando": achievements in progress or available, with their measured progress. */
export function ChallengeProgressList ({ items, formatProgress }: { items: ProgressionAchievement[], formatProgress?: (a: ProgressionAchievement) => string }) {
  if (items.length === 0) return <p className={styles.empty}>No hay retos activos por ahora.</p>
  return (
    <ul className={styles.challenges}>
      {items.map(a => (
        <li key={a.code}>
          <AchievementBadge name={a.name} icon={a.icon} color={a.color} shape={a.shape} state={a.state} size={44} decorative />
          <div className={styles.challengeBody}>
            <div className={styles.progressHead}><strong>{a.name}</strong><span>+{a.xp} XP</span></div>
            <span className={styles.muted}>{a.description}</span>
            <Meter value={ratio(a.progress, a.target)} label={`Progreso de ${a.name}`} color={a.color} />
            {a.target && <span className={styles.muted}>{formatProgress ? formatProgress(a) : `${a.progress ?? 0} / ${a.target}`}</span>}
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Level roadmap: horizontal on wide screens, vertical on narrow ones (container query). */
export function LevelRoadmap ({ levels }: { levels: ProgressionLevel[] }) {
  return (
    <div className={styles.roadmapWrap}>
      <ol className={styles.roadmap}>
        {levels.map(l => (
          <li key={l.code} data-state={l.state} style={{ ['--level-color' as string]: l.color }} aria-current={l.state === 'CURRENT' ? 'step' : undefined}>
            <span className={styles.roadmapDot} aria-hidden='true'><Glyph name={l.state === 'LOCKED' ? 'lock' : l.icon} size={18} /></span>
            <strong>{l.name}</strong>
            <span className={styles.muted}>{l.minXp} XP</span>
            {l.requiresNames.length > 0 && <span className={styles.muted}>Requiere: {l.requiresNames.join(', ')}</span>}
          </li>
        ))}
      </ol>
    </div>
  )
}

export function FeatureList ({ features }: { features: ProgressionFeature[] }) {
  return (
    <ul className={styles.features}>
      {features.map(f => (
        <li key={f.key} data-state={f.state}>
          <span className={styles.featureIcon} aria-hidden='true'><Glyph name={isFeatureUsable(f.state) ? f.icon : 'lock'} /></span>
          <div>
            <strong>{f.name}</strong>
            <span className={styles.muted}>{featureStatusText(f)}</span>
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Shown instead of a gated screen. The action is navigation only; the backend still enforces the gate. */
export function FeatureLockedState ({ feature, action }: { feature: ProgressionFeature, action?: ReactNode }) {
  const titleId = useId()
  const revoked = feature.state === 'REVOKED'
  const paused = feature.state === 'RESTRICTED'
  const title = revoked ? `${feature.name} está suspendida` : paused ? `${feature.name} está en pausa` : feature.lockedTitle
  const description = revoked
    ? 'Esta funcionalidad fue suspendida para tu comercio. Contacta a soporte.'
    : paused
      ? 'Tus ventas efectivas cambiaron después de una devolución. Conservas tu logro histórico, tus datos, tus conversaciones y tu equipo; se reactiva automáticamente con tu próxima venta.'
      : feature.lockedDescription
  return (
    <section className={styles.locked} aria-labelledby={titleId} data-state={feature.state}>
      <span className={styles.lockedIcon} aria-hidden='true'><Glyph name={feature.icon} size={36} /><span><Glyph name='lock' size={16} /></span></span>
      <h2 id={titleId}>{title}</h2>
      <p>{description}</p>
      {!revoked && !paused && <p className={styles.requirement}><Glyph name='medal' size={16} /><span>Se desbloquea con la medalla <strong>{feature.unlockedByName}</strong></span></p>}
      {!revoked && action}
    </section>
  )
}

/**
 * Notice shown above a usable feature whose backing changed (GRACE_PERIOD) or that is still
 * consolidating (PROVISIONAL is silent). Never blocks the screen.
 */
export function FeatureEligibilityNotice ({ feature }: { feature: Pick<ProgressionFeature, 'state' | 'name' | 'unlockedByName' | 'graceEndsAt'> }) {
  if (feature.state !== 'GRACE_PERIOD') return null
  return (
    <p className={styles.eligibilityNotice} role='status'>
      <Glyph name='medal' size={16} />
      <span>
        Tus ventas se devolvieron o anularon: por eso tu nivel actual bajó y {feature.name} ya no tiene una venta que lo respalde.
        No lo perdiste de inmediato: puedes seguir usándolo con normalidad{feature.graceEndsAt ? <> hasta el <strong>{bogotaDate(feature.graceEndsAt)}</strong></> : null}.
        Si registras una venta antes, sigue activo sin cambios; si no, se pausa sin borrar nada y se reactiva con tu próxima venta.
      </span>
    </p>
  )
}

export function RewardSyncStatus ({ status, pending }: { status: string, pending: number }) {
  if (status === 'NOT_LINKED' || status === 'CENTRAL') return null
  const text = status === 'SYNCED' ? 'Progreso sincronizado' : status === 'ERROR' ? 'Sin conexión con la central: tu progreso se guarda localmente' : `Sincronizando ${pending} venta${pending === 1 ? '' : 's'}`
  return <span className={styles.sync} data-status={status} role='status'>{text}</span>
}

/** Celebration dialog. Animation respects prefers-reduced-motion; dismissal is the caller's (persistent ack). */
export function RewardCelebration ({ open, title, message, badge, unlocked, onClose, action }: {
  open: boolean
  title: string
  message: string
  badge?: Pick<ProgressionAchievement, 'name' | 'icon' | 'color' | 'shape' | 'rarity'>
  unlocked?: string[]
  onClose: () => void
  action?: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal?.()
    if (!open && dialog.open) dialog.close()
  }, [open])
  return (
    <dialog ref={ref} className={styles.celebration} aria-labelledby={titleId} onClose={onClose} onCancel={onClose}>
      <div className={styles.burst} aria-hidden='true'>{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ ['--i' as string]: i }} />)}</div>
      {badge && <div className={styles.celebrationBadge}><AchievementBadge {...badge} state='EARNED' size={112} /></div>}
      <h2 id={titleId}>{title}</h2>
      <p>{message}</p>
      {unlocked && unlocked.length > 0 && (
        <ul className={styles.unlocked} aria-label='Funcionalidades desbloqueadas'>{unlocked.map(u => <li key={u}><Glyph name='star' size={14} />{u}</li>)}</ul>
      )}
      <div className={styles.celebrationActions}>
        {action}
        <button type='button' className={styles.primary} onClick={onClose} autoFocus>Continuar</button>
      </div>
    </dialog>
  )
}
