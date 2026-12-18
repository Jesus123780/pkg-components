import React from 'react'
import { LateralStoreInfo } from './index'
import type { Meta, StoryObj } from '@storybook/react'
import { useArgs } from '@storybook/preview-api'
import { fn } from '@storybook/test'

const meta: Meta<typeof LateralStoreInfo> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      story: { inline: false, height: 440 },
      description: {
        component: 'Panel lateral de un establecimiento. La primera pestaña muestra calificación, pedido mínimo y favoritos. La segunda presenta los horarios por día.\n\n' +
          'Al elegir una estrella, `setRating` recibe la puntuación y `setRatingStar` recibe el objeto con `variables.data.rScore`. Cambia de pestaña para comprobar los turnos y los días cerrados.'
      }
    }
  },
  title: 'organisms/LateralStoreInfo',
  component: LateralStoreInfo,
  argTypes: {
    active: { control: 'radio', options: [0, 1], description: '0 muestra la tienda y 1 los horarios.' },
    rating: { control: { type: 'range', min: 0, max: 5, step: 1 }, description: 'Puntuación de la tienda.' },
    fState: { control: 'radio', options: [0, 1], description: '1 indica que la tienda está en favoritos.' },
    minOrder: { control: 'number', description: 'Importe mínimo del pedido.' }
  },
  args: {
    active: 0,
    fState: 0,
    idStore: 'cafeteria',
    minOrder: 12000,
    rating: 0,
    show: true,
    steps: ['Tienda', 'Horarios'],
    schedulesStore: [
      { day: 'Lunes', horarios: [{ horaInicio: '08:00', horaFin: '18:00' }] },
      { day: 'Domingo', horarios: [{ horaInicio: '', horaFin: '' }] }
    ],
    setRatingStar: fn(),
    handleClose: fn(),
    setActive: fn(),
    setRating: fn(),
    handleOverActive: fn(),
    removeFav: fn(),
    addFav: fn()
  },
  render: function Store (args) {
    const [, update] = useArgs<React.ComponentProps<typeof LateralStoreInfo>>()
    return (
      <>
        <button type='button' onClick={() => update({ show: true })}>Ver tienda</button>
        <LateralStoreInfo
          {...args}
          handleClose={() => { args.handleClose(); update({ show: false }) }}
          setActive={active => { args.setActive(active); update({ active }) }}
          setRating={rating => { args.setRating(rating); update({ rating }) }}
          addFav={id => { args.addFav(id); update({ fState: 1 }) }}
          removeFav={(id, state) => { args.removeFav(id, state); update({ fState: 0 }) }}
        />
      </>
    )
  }
}

export default meta
type Story = StoryObj<typeof LateralStoreInfo>

export const TemplateLateralStoreInfo: Story = { name: 'Calificar y marcar como favorita' }
export const Horarios: Story = { args: { active: 1 } }
