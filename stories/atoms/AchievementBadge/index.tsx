'use client'

import { useId } from 'react'
import { GLYPHS } from './glyphs'
import styles from './styles.module.css'

export type AchievementBadgeShape = 'circle' | 'shield' | 'hexagon' | 'star'
export type AchievementBadgeState = 'LOCKED' | 'AVAILABLE' | 'IN_PROGRESS' | 'PENDING_VALIDATION' | 'EARNED' | 'REVOKED' | 'EXPIRED' | 'DRAFT'

export interface AchievementBadgeProps {
  name: string
  icon: string
  color: string
  shape: AchievementBadgeShape | string
  state: AchievementBadgeState | string
  rarity?: string
  /** 0..1 progress ring for IN_PROGRESS. */
  progress?: number
  size?: number
  /** Decorative when the name is already rendered next to the badge. */
  decorative?: boolean
}

const SHAPES: Record<AchievementBadgeShape, string> = {
  circle: 'M50 14a34 34 0 1 1 0 68 34 34 0 0 1 0-68z',
  shield: 'M50 12l32 10v24c0 20-14 33-32 40-18-7-32-20-32-40V22z',
  hexagon: 'M50 12l33 19v38L50 88 17 69V31z',
  star: 'M50 10l10 17 19-4-4 19 16 12-17 10 2 19-19-5-7 18-7-18-19 5 2-19-17-10 16-12-4-19 19 4z'
}

const STATE_LABEL: Record<string, string> = {
  EARNED: 'obtenida',
  PENDING_VALIDATION: 'pendiente de validación',
  IN_PROGRESS: 'en progreso',
  AVAILABLE: 'disponible',
  LOCKED: 'bloqueada',
  REVOKED: 'revocada',
  EXPIRED: 'expirada',
  DRAFT: 'próximamente'
}

/** Ribbon medal. Earned medals use the program color; any other state is rendered desaturated with a status mark. */
export function AchievementBadge ({ name, icon, color, shape, state, rarity = 'common', progress, size = 88, decorative = false }: AchievementBadgeProps) {
  const id = useId().replace(/:/g, '')
  const lit = state === 'EARNED' || state === 'PENDING_VALIDATION'
  const path = SHAPES[(shape as AchievementBadgeShape)] ?? SHAPES.circle
  const glyph = GLYPHS[icon] ?? GLYPHS.star
  const ring = state === 'IN_PROGRESS' && progress !== undefined ? Math.max(0, Math.min(1, progress)) : null
  const label = `Medalla ${name}, ${STATE_LABEL[state] ?? state.toLowerCase()}`
  return (
    <svg
      className={`${styles.badge} ${lit ? styles.lit : styles.dim} ${styles[`rarity_${rarity}`] ?? ''} ${state === 'PENDING_VALIDATION' ? styles.pending : ''}`}
      width={size} height={size * 1.15} viewBox='0 0 100 115'
      role={decorative ? undefined : 'img'} aria-hidden={decorative || undefined} aria-label={decorative ? undefined : label}
      style={{ ['--badge-color' as string]: color }}
    >
      <defs>
        <linearGradient id={`m${id}`} x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0' stopColor='var(--badge-light)' />
          <stop offset='1' stopColor='var(--badge-fill)' />
        </linearGradient>
      </defs>
      <path className={styles.ribbonLeft} d='M34 70 24 112l14-8 8 11 8-40z' />
      <path className={styles.ribbonRight} d='M66 70l10 42-14-8-8 11-8-40z' />
      <path d={path} fill={`url(#m${id})`} className={styles.body} />
      <path d={path} className={styles.rim} transform='translate(50 49) scale(.82) translate(-50 -49)' />
      {ring !== null && (
        <circle className={styles.ring} cx='50' cy='49' r='40' pathLength={100} strokeDasharray={`${ring * 100} 100`} transform='rotate(-90 50 49)' />
      )}
      <g transform='translate(35 34) scale(1.25)' className={styles.glyph}><path d={glyph} /></g>
      {(state === 'LOCKED' || state === 'DRAFT' || state === 'REVOKED' || state === 'EXPIRED') && (
        <g className={styles.mark} transform='translate(64 62)'>
          <circle cx='12' cy='12' r='12' />
          <g transform='translate(4.5 4.5) scale(.62)'><path d={state === 'LOCKED' ? GLYPHS.lock : state === 'DRAFT' ? GLYPHS.hourglass : 'M5 5l14 14M19 5 5 19'} /></g>
        </g>
      )}
    </svg>
  )
}
