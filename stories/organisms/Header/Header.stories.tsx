import { userEvent, within } from '@storybook/test'
import type { StoryObj } from '@storybook/react'
import React from 'react'
import { Icon } from '../../atoms/Icon'
import { Header } from './index'

export default {
  tags: ['autodocs'],
  parameters: {
    docs: {
      story: { inline: false, height: 440 },
      description: {
        component: 'Cabecera de la aplicación con acceso a ventas, sesión y notificaciones. El ejemplo de escritorio y el móvil muestran cómo se distribuyen las acciones.\n\n' +
          'Prueba una ventana estrecha y compara `isMobile` con `salesOpen`. Mantén el estado de permisos y suscripciones sincronizado con la aplicación.'
      }
    }
  },
  title: 'organisms/Header',
  component: Header,
  argTypes: {
    isMobile: { control: 'boolean' },
    salesOpen: { control: 'boolean' }
  }
}

type Story = StoryObj<typeof Header>

export const Default: Story = {
  args: { isMobile: false, salesOpen: false }
}

export const TestHeader: Story = {
  args: { ...Default.args, canCreateSale: true },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByText(/Crear una venta/i))
  }
}

export const Responsive = {
  args: {
    isMobile: true,
    showOrders: true,
    showActivity: true,
    canCreateSale: true,
    storeSlot: (
      <button
        type='button'
        aria-label='Comercio Remo comidas, SUPERADMIN'
        style={{ display: 'flex', alignItems: 'center', gap: 4, minHeight: 44, padding: '4px 7px 4px 4px', border: '1px solid #ddd', borderRadius: 999, background: '#fff', color: '#252525', font: 'inherit', textAlign: 'left' }}
      >
        <span aria-hidden='true' style={{ display: 'grid', placeItems: 'center', flex: 'none', width: 30, height: 30, borderRadius: '50%', background: '#dcfce7', color: '#16733b' }}>RC</span>
        <span aria-hidden='true' style={{ color: '#16733b' }}><Icon icon='IconShield' size={13} color='currentColor' /></span>
      </button>
    )
  }
}

export const ResponsiveDesktop = {
  args: {
    ...Responsive.args,
    isMobile: false,
    storeSlot: (
      <button
        type='button'
        aria-label='Comercio Remo comidas, SUPERADMIN'
        style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, minHeight: 44, maxWidth: '100%', padding: '4px 10px', border: '1px solid #ddd', borderRadius: 999, background: '#fff', color: '#252525', font: 'inherit', textAlign: 'left' }}
      >
        <span aria-hidden='true' style={{ display: 'grid', placeItems: 'center', flex: 'none', width: 30, height: 30, borderRadius: '50%', background: '#dcfce7', color: '#16733b' }}>RC</span>
        <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Remo comidas<br /><small>SUPERADMIN</small></span>
        <span aria-hidden='true'>⌄</span>
      </button>
    )
  }
}
