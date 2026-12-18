import type { Meta, StoryObj } from '@storybook/react'
import { ButtonContent } from './ButtonContent'

const meta: Meta<typeof ButtonContent> = {
  component: ButtonContent,
  title: 'atoms/ButtonContent',
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'Texto interno de `GoogleLogin`: aplica el relleno y el peso del botón. `icon` solo afecta al relleno izquierdo (sin ícono añade 10 px); no renderiza el ícono.'
      }
    }
  },
  args: { children: 'Continuar con Google' },
  argTypes: {
    children: { control: 'text' },
    icon: { control: false, description: 'Si hay ícono, elimina el relleno izquierdo.' }
  }
}

export default meta
type Story = StoryObj<typeof ButtonContent>

/** Junto a un ícono: sin relleno izquierdo. */
export const Primary: Story = { args: { icon: <span /> } }

/** Sin ícono: relleno a ambos lados. */
export const WithoutIcon: Story = { args: { icon: undefined } }
