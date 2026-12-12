import { userEvent, within } from '@storybook/testing-library'
import React from 'react'
import { Icon } from '../../atoms/Icon'
import { Header } from './index'

export default {
  title: 'organisms/Header',
  component: Header,
  argTypes: {
    isMobile: { control: 'boolean' },
    salesOpen: { control: 'boolean' }
  }
}

const Template = (args) => {
  return <Header {...args} />
}

export const Default = Template.bind({})
Default.args = {
  isMobile: false,
  salesOpen: false
}

export const TestHeader = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)

    // Obtén una referencia al botón que abre el modal de ventas
    const salesButton = canvas.getByText(/Crear una venta/i)
    // Simula un clic en el botón
    await userEvent.click(salesButton)
    // Si hay otros elementos o acciones que desees probar, puedes continuar aquí...
  }
}
TestHeader.args = Default.args // Usa las mismas props que el story Default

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
