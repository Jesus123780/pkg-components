import type { Meta, StoryObj } from '@storybook/react'

import { ProgressMeter } from './index'

const meta = {
  title: 'Molecules/ProgressMeter',
  component: ProgressMeter,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `
Avance hacia una meta (p. ej. unidades facturadas de las facturables). Para repartir un total entre estados usa \`SegmentedProgress\`.

- \`role='progressbar'\` con \`aria-valuenow\` en porcentaje y \`aria-valuetext\` con el texto de apoyo.
- El porcentaje se trunca: 99,9 % se muestra como 99 %, nunca 100 % sin estar completo.
- Pista neutra mientras avanza; el color semántico (\`completeTone\`) aparece solo al completar.
        `
      }
    }
  },
  tags: ['autodocs'],
  args: { label: 'Facturación', value: 3, max: 10, caption: '3 de 10 unidades facturadas' }
} satisfies Meta<typeof ProgressMeter>

export default meta
type Story = StoryObj<typeof meta>

export const EnCurso: Story = {}
export const SinAvance: Story = { args: { value: 0, caption: '0 de 10 unidades facturadas' } }
export const Completo: Story = { args: { value: 10, caption: 'Todo facturado' } }
export const ConContenidoLateral: Story = { args: { aside: '$ 13.500 por facturar' } }
