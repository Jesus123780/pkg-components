'use client'

import { useId, type ReactNode } from 'react'
import { Icon } from '../../atoms/Icon'
import { StatusTag, type StatusTone } from '../../atoms/StatusTag'
import styles from './styles.module.css'

export function RewardsSummary ({ experience, coins, challenges }: {
  experience: string
  coins: string
  challenges: string
}) {
  return (
    <dl className={styles.summary} aria-label='Resumen de recompensas'>
      <div><dt>Experiencia</dt><dd>{experience} <small>XP</small></dd></div>
      <div><dt>Monedas disponibles</dt><dd>{coins}</dd></div>
      <div><dt>Retos publicados</dt><dd>{challenges}</dd></div>
    </dl>
  )
}

const levelIcons = { badge: 'IconMiniCheck', star: 'IconStar', goal: 'IconGoal', promo: 'IconPromo' } as const

export function RewardsLevelCard ({ name, color, icon, experience, nextLevel, remaining, progress }: {
  name: string | null
  color?: string
  icon?: keyof typeof levelIcons
  experience: string
  nextLevel?: string
  remaining?: string
  progress?: number
}) {
  return (
    <div className={styles.levelCard} style={{ borderInlineStartColor: color }}>
      <span className={styles.icon} aria-hidden='true'><Icon icon={levelIcons[icon ?? 'badge']} size={20} /></span>
      <div className={styles.itemContent}>
        <strong>{name ?? 'Sin nivel alcanzado'}</strong>
        <span>{experience} XP confirmados</span>
        {nextLevel && <span>Faltan {remaining} XP para {nextLevel}.</span>}
        {nextLevel && progress !== undefined && <progress aria-label={`Progreso hacia ${nextLevel}`} max={100} value={progress} />}
        {name && !nextLevel && <span>Nivel máximo del programa</span>}
      </div>
    </div>
  )
}

export function RewardsPanel ({ title, action, children }: {
  title: string
  action?: ReactNode
  children: ReactNode
}) {
  const titleId = useId()
  return (
    <section className={styles.panel} aria-labelledby={titleId}>
      <div className={styles.header}>
        <h2 id={titleId}>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

export function RewardChallengeCard ({ name, version, selected, onSelect }: {
  name: string
  version: number
  selected: boolean
  onSelect: () => void
}) {
  return (
    <button type='button' className={styles.challenge} aria-pressed={selected} onClick={onSelect}>
      <span className={styles.icon} aria-hidden='true'><Icon icon='IconGoal' size={19} /></span>
      <span className={styles.name}>{name}</span>
      <StatusTag label={version > 0 ? 'Publicado' : 'Borrador'} tone={version > 0 ? 'success' : 'pending'} size='sm' hideIcon />
    </button>
  )
}

export function RewardsCatalogCard ({ name, price, action }: {
  name: string
  price: string
  action: ReactNode
}) {
  return (
    <div className={styles.catalogItem}>
      <span className={styles.icon} aria-hidden='true'><Icon icon='IconWallet' size={18} /></span>
      <div className={styles.itemContent}>
        <strong>{name}</strong>
        <span>{price}</span>
      </div>
      {action}
    </div>
  )
}

export function RewardsActivity ({ items }: {
  items: ReadonlyArray<{
    id: string
    label: string
    detail: string
    value: string
    status?: { label: string, tone: StatusTone }
    action?: ReactNode
  }>
}) {
  return (
    <ul className={styles.activity}>
      {items.map(item => (
        <li key={item.id}>
          <div className={styles.itemContent}><strong>{item.label}</strong><span>{item.detail}</span></div>
          <div className={styles.activityValue}>
            <strong>{item.value}</strong>
            {item.status && <StatusTag label={item.status.label} tone={item.status.tone} size='sm' hideIcon />}
            {item.action}
          </div>
        </li>
      ))}
    </ul>
  )
}
