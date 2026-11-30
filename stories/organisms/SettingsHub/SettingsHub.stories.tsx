import type { Meta, StoryObj } from '@storybook/react'

import { SettingsHub } from './index'

const meta: Meta<typeof SettingsHub> = {
  component: SettingsHub,
  title: 'organisms/SettingsHub'
}

export default meta
type Story = StoryObj<typeof SettingsHub>

export const Primary: Story = {
  args: {
    title: 'Configuración',
    description: 'Administra tus preferencias y los datos de tu tienda.',
    groups: [
      {
        id: 'account',
        title: 'Tu cuenta',
        description: 'Solo te afecta a ti.',
        items: [
          { title: 'Mi perfil', description: 'Página de inicio, apariencia y avisos.', icon: 'IconUser', href: '/configuration/profile' },
          { title: 'Notificaciones', description: 'Avisos en este dispositivo.', icon: 'IconNotification', href: '/configuration/notifications' }
        ]
      },
      {
        id: 'business',
        title: 'Negocio',
        items: [
          { title: 'Configuración general', description: 'Moneda, impuestos y recibos.', icon: 'IconConfig', href: '/configuration/general', badge: 'Solo propietario' }
        ]
      }
    ]
  }
}
