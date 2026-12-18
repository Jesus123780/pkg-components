import type { Meta, StoryObj } from '@storybook/react'

import { CircularProgress } from './index'
import { getGlobalStyle } from '../../../helpers'

const meta: Meta<typeof CircularProgress> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Representa el avance en un anillo. El diámetro viene de `size` y el grosor del trazo de `strokeWidth`.\n\n' +
          'Prueba el inicio, un valor intermedio y el objetivo. El límite `progressLimit` vale 100 de forma predeterminada.'
      }
    }
  },
  component: CircularProgress,
  title: 'Molecules/CircularProgress'
}

export default meta
type Story = StoryObj<typeof CircularProgress>

export const Primary: Story = {
  args: {
    size: 150,
    // Change the size of the progress stroke
    strokeWidth: 5,
    // Progress percentage to be filled
    progress: 58,
    // Progress bar color
    progressBar: getGlobalStyle('--color-icons-primary'),
    // Progress outer border color
    progressBorder: '#ddd'
  }
}
