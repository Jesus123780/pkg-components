import type { Meta, StoryObj } from '@storybook/react'
import { Button } from '../../atoms'
import { AlertInfo } from './index'

const meta: Meta<typeof AlertInfo> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Muestra información junto al contenido al que afecta. Combina `type` con un `message` que explique qué hacer.\n\n' +
          'Compara los estados informativo, de advertencia y de error. Añade `onClose` y `closeLabel` si el aviso se puede descartar.'
      }
    }
  },
  component: AlertInfo,
  title: 'molecules/AlertInfo',
  argTypes: {
    type: { control: 'select' },
    message: { control: 'text' }
  },
  args: {
    type: 'info',
    message: 'La venta se guardará como borrador.'
  }
}

export default meta
type Story = StoryObj<typeof AlertInfo>

export const AlertInfoMain: Story = {
  args: {
    type: 'info',
    message: 'La venta se guardará como borrador.'
  }
}

export const AlertInfoWarning: Story = {
  args: {
    type: 'warning',
    message: 'Quedan dos unidades disponibles.'
  }
}

export const AlertInfoError: Story = {
  args: {
    type: 'error',
    message: 'No se pudo guardar el pedido.'
  }
}

export const AlertInfoWithActions: Story = {
  args: {
    type: 'warning',
    size: 'sm',
    title: '1 producto necesita revisión',
    message: 'Corrige la información pendiente para continuar.',
    actions: (
      <>
        <Button primary type='button'>Revisar producto</Button>
        <Button type='button'>Omitir producto</Button>
      </>
    )
  }
}
