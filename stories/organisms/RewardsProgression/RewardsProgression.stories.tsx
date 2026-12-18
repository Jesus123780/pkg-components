import type { Meta, StoryObj } from '@storybook/react'
import { useState } from 'react'
import { AchievementGallery, MerchantLevelChip, ChallengeProgressList, FeatureList, FeatureLockedState, LevelRoadmap, MerchantLevelCard, ProgressionPanel, RewardCelebration, RewardSyncStatus, type ProgressionAchievement, type ProgressionLevel } from './index'

const meta: Meta = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Conjunto de vistas de niveles, retos, medallas y funcionalidades desbloqueables. **Dashboard** combina varias piezas y **Header Level Chip** resume el nivel en una cabecera.\n\n' +
          'Compara un requisito pendiente, una función pausada y una recompensa obtenida. En la vista oscura revisa las etiquetas de estado además del color.'
      }
    }
  },
  title: 'organisms/RewardsProgression'
}
export default meta

const level = (code: string, name: string, minXp: string, color: string, icon: string, state: string, requiresNames: string[] = []): ProgressionLevel => ({ code, name, minXp, color, icon, state, requiresNames, unlocks: [] })
const levels = [
  level('beginner', 'Principiante', '0', '#8a94a6', 'seedling', 'REACHED'),
  level('iron', 'Hierro', '100', '#6b7a8f', 'shield', 'REACHED', ['Primera venta']),
  level('bronze', 'Bronce', '500', '#b0703c', 'medal', 'CURRENT'),
  level('silver', 'Plata', '1.500', '#9aa7b8', 'medal', 'LOCKED'),
  level('gold', 'Oro', '5.000', '#d4a017', 'trophy', 'LOCKED'),
  level('platinum', 'Platino', '10.000', '#5fb3b3', 'gem', 'LOCKED'),
  level('diamond', 'Diamante', '25.000', '#4f8ef7', 'gem', 'LOCKED'),
  level('legend', 'Leyenda', '50.000', '#9b59d0', 'crown', 'LOCKED')
]
const a = (code: string, name: string, icon: string, color: string, shape: string, state: string, progress: string | null = null, target: string | null = null): ProgressionAchievement =>
  ({ code, name, description: `Descripción de ${name}`, category: 'sales', icon, color, shape, rarity: 'common', xp: 100, state, draftReason: null, progress, target, unit: 'count', earnedAt: null })
const achievements = [
  a('first_sale', 'Primera venta', 'cart', '#c2771c', 'circle', 'EARNED'),
  a('first_steps', 'Primer paso', 'footprints', '#16a34a', 'shield', 'IN_PROGRESS', '4', '10'),
  a('unstoppable', 'Imparable', 'bolt', '#ea580c', 'hexagon', 'AVAILABLE', '0', '100'),
  a('connected', 'Conectado', 'whatsapp', '#22c55e', 'circle', 'LOCKED'),
  a('legend', 'Leyenda comercial', 'crown', '#d4a017', 'star', 'PENDING_VALIDATION'),
  a('visionary', 'Visionario', 'telescope', '#7c3aed', 'star', 'DRAFT')
]
const feature = { key: 'whatsapp.access', name: 'WhatsApp', description: '', icon: 'whatsapp', state: 'LOCKED', lockedTitle: 'Conecta con tus clientes', lockedDescription: 'Realiza tu primera venta para desbloquear WhatsApp y comenzar a comunicarte con tus clientes.', actionLabel: 'Ir a vender', actionHref: '/sales', unlockedByName: 'Primera venta' }

export const Dashboard: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 16, maxWidth: 1100 }}>
      <MerchantLevelCard level={levels[2]} next={levels[3]} xp='740' remainingXp='760' progress={0.24} missingRequirements={[]}
        stats={[{ label: 'Medallas', value: '3 / 15', icon: 'medal' }, { label: 'Racha', value: '5 días', icon: 'flame' }, { label: 'Beneficios', value: '2', icon: 'star' }]} />
      <ProgressionPanel title='Ruta de niveles'><LevelRoadmap levels={levels} /></ProgressionPanel>
      <ProgressionPanel title='Continúa avanzando' action={<RewardSyncStatus status='PENDING' pending={2} />}>
        <ChallengeProgressList items={achievements.filter(x => x.state === 'IN_PROGRESS' || x.state === 'AVAILABLE')} />
      </ProgressionPanel>
      <ProgressionPanel title='Funcionalidades'><FeatureList features={[{ ...feature, state: 'UNLOCKED' }, { ...feature, key: 'employees.invite', name: 'Invitar empleados', icon: 'users' }]} /></ProgressionPanel>
      <ProgressionPanel title='Colección de logros' description='3 de 15 medallas obtenidas'><AchievementGallery achievements={achievements} onSelect={() => undefined} /></ProgressionPanel>
    </div>
  )
}
export const Dark: StoryObj = { render: () => <div data-theme='dark' style={{ background: '#0b0e0f', padding: 16 }}>{Dashboard.render?.({}, {} as never)}</div> }
export const LockedFeature: StoryObj = { render: () => <FeatureLockedState feature={feature} action={<a href='/sales'>Ir a vender</a>} /> }
/** Benefit states after a refund: provisional, grace period and paused (never deleted). */
export const EligibilityStates: StoryObj = {
  render: () => (
    <ProgressionPanel title='Funcionalidades'>
      <FeatureList features={[
        { ...feature, state: 'PROVISIONAL' },
        { ...feature, key: 'employees.invite', name: 'Invitar empleados', icon: 'users', state: 'GRACE_PERIOD', graceEndsAt: '2026-12-07T15:00:00.000Z' },
        { ...feature, key: 'x', name: 'Campañas', state: 'RESTRICTED' }
      ]} />
    </ProgressionPanel>
  )
}
export const PausedFeature: StoryObj = { render: () => <FeatureLockedState feature={{ ...feature, state: 'RESTRICTED' }} action={<a href='/sales'>Ir a vender</a>} /> }
export const Celebration: StoryObj = {
  render: () => {
    const [open, setOpen] = useState(true)
    return (
      <>
        <button type='button' onClick={() => setOpen(true)}>Abrir</button>
        <RewardCelebration open={open} onClose={() => setOpen(false)} title='¡Primera venta completada!' message='Ganaste 100 XP y subiste a Hierro.'
          badge={{ name: 'Primera venta', icon: 'cart', color: '#c2771c', shape: 'circle', rarity: 'common' }} unlocked={['WhatsApp', 'Invitar empleados']} />
      </>
    )
  }
}

/** Header indicator: normal, grace period, paused and compact (mobile). */
export const HeaderLevelChip: StoryObj = {
  render: () => (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center', padding: 16 }}>
      <MerchantLevelChip level={levels[1]} xp='100' next={levels[2]} remainingXp='400' progress={0} />
      <MerchantLevelChip level={levels[2]} xp='740' next={levels[3]} remainingXp='760' progress={0.24} attention='GRACE_PERIOD' />
      <MerchantLevelChip level={levels[1]} xp='100' next={levels[2]} remainingXp='400' progress={0} attention='RESTRICTED' />
      <MerchantLevelChip level={levels[1]} xp='100' next={levels[2]} remainingXp='400' progress={0} compact />
    </div>
  )
}

/** After refunding the only sale: current level drops, history and paused XP are explained. */
export const LevelAfterFullRefund: StoryObj = {
  render: () => <MerchantLevelCard level={levels[0]} next={levels[1]} xp='0' remainingXp='100' progress={0} missingRequirements={['Primera venta']} highest={levels[1]} pausedXp='100' />
}
