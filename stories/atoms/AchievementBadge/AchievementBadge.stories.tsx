import type { Meta, StoryObj } from '@storybook/react'
import { AchievementBadge } from './index'

const meta: Meta<typeof AchievementBadge> = {
  title: 'atoms/AchievementBadge',
  component: AchievementBadge,
  args: { name: 'Primera venta', icon: 'cart', color: '#c2771c', shape: 'circle', state: 'EARNED', rarity: 'common', size: 88 }
}
export default meta
type Story = StoryObj<typeof AchievementBadge>

export const Earned: Story = {}
export const InProgress: Story = { args: { state: 'IN_PROGRESS', progress: 0.4, shape: 'shield', icon: 'bolt' } }
export const Locked: Story = { args: { state: 'LOCKED', shape: 'hexagon', icon: 'whatsapp' } }
export const Pending: Story = { args: { state: 'PENDING_VALIDATION', shape: 'star', icon: 'crown', rarity: 'legendary', color: '#d4a017' } }
export const Draft: Story = { args: { state: 'DRAFT', icon: 'telescope' } }
export const Shapes: Story = {
  render: args => (
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
      {(['circle', 'shield', 'hexagon', 'star'] as const).map(shape => <AchievementBadge key={shape} {...args} shape={shape} />)}
    </div>
  )
}
