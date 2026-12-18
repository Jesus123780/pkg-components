import type { Meta, StoryObj } from '@storybook/react'
import { RewardChallengeCard, RewardsCatalogCard, RewardsLevelCard, RewardsPanel, RewardsSummary } from './index'

const meta = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Resume el progreso del comercio con experiencia, monedas y retos publicados.\n\n' +
          'Usa `experience` para el nivel y el avance, `coins` para el saldo y `challenges` para las metas. Revisa cómo se identifica el siguiente nivel.'
      }
    }
  // eslint-disable-next-line
  }, title: 'Organisms/RewardsDashboard', component: RewardsSummary } satisfies Meta<typeof RewardsSummary>
export default meta

export const Overview: StoryObj<typeof meta> = {
  args: { experience: '500', coins: '80', challenges: '1' },
  render: args => (
    <div style={{ display: 'grid', gap: 16, maxWidth: 720 }}>
      <RewardsSummary {...args} />
      <RewardsPanel title='Nivel del comercio'>
        <RewardsLevelCard name='Plata' color='#929da5' icon='star' experience='1.500' nextLevel='Oro' remaining='3.500' progress={12} />
      </RewardsPanel>
      <RewardsPanel title='Retos'>
        <RewardChallengeCard name='Ventas de febrero' version={1} selected onSelect={() => undefined} />
      </RewardsPanel>
      <RewardsPanel title='Catálogo'>
        <RewardsCatalogCard name='Taller de inventario' price='40 monedas' action={<button type='button'>Canjear</button>} />
      </RewardsPanel>
    </div>
  )
}
