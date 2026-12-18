import type { Meta, StoryObj } from '@storybook/react'

import { SettingsHub } from './index'

const meta: Meta<typeof SettingsHub> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Organiza la navegación de ajustes en grupos. Cada entrada combina una etiqueta, una descripción, un icono y una ruta de destino.\n\n' +
          'Agrupa las opciones relacionadas en `groups` y utiliza una insignia breve para señalar una opción que requiere atención.'
      }
    }
  },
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
