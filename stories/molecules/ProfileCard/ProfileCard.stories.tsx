import type { Meta, StoryObj } from '@storybook/react'
import { ProfileCard } from './index'

const meta: Meta<typeof ProfileCard> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Presenta la identidad y el estado de un usuario. La tarjeta muestra `user.name` y `user.email`. Si el correo del usuario es nulo, utiliza `eEmail`.\n\n' +
          'Usa una o dos iniciales en `displayText` para que quepan en el avatar. La etiqueta refleja el valor de `status`. Prueba una dirección de correo larga dentro de la tarjeta.'
      }
    }
  },
  component: ProfileCard,
  title: 'molecules/ProfileCard'
}

export default meta
type Story = StoryObj<typeof ProfileCard>

export const Primary: Story = {
  args: {
    eEmail: 'equipo@example.com',
    status: 'ACTIVE',
    displayText: 'CL',
    bgColor: '#EAF2FF',
    color: '#234D8A',
    borderColor: '#234D8A',
    user: { name: 'Camila López', email: 'equipo@example.com' }
  }
}
export const Inactivo: Story = {
  args: { ...Primary.args, status: 'INACTIVE' }
}
