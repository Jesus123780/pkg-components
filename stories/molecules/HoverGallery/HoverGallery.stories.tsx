import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { fn } from '@storybook/test'
import { CardProducts } from '../../organisms/CardProducts'
import { MiniCardProduct } from '../../organisms/MiniCardProduct'
import { CatalogImagesProvider, HoverGallery, useHoverGallery } from './index'

const picture = (label: string, color: string): string =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="${color}"/><text x="200" y="165" font-size="60" text-anchor="middle" fill="white" font-family="sans-serif">${label}</text></svg>`)}`

const IMAGES = [picture('1', '#b5651d'), picture('2', '#2f7d5b'), picture('3', '#31588a'), picture('4', '#8a3158')]

const meta: Meta = {
  title: 'molecules/HoverGallery',
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Al pasar el puntero (o enfocar con el teclado) una tarjeta, su imagen se convierte en un carrusel con las demás imágenes del producto o complemento. `CatalogImagesProvider` recibe la función que las carga; con una sola imagen no cambia nada.'
      }
    }
  },
  decorators: [Story => <CatalogImagesProvider loader={async () => IMAGES}><Story /></CatalogImagesProvider>]
}

export default meta

const card = { pId: 'p1', pName: 'Hamburguesa', ProDescription: 'Lorem ipsum dolor sit amet', ProImage: '', ProPrice: '$ 17.000,40', plainPrice: 17000, ProDescuento: 18000, discount: '$ 18.000,00' }
const Mini = MiniCardProduct as unknown as React.FC<Record<string, unknown>>
const Store = CardProducts as unknown as React.FC<Record<string, unknown>>

export const PointOfSale: StoryObj = {
  render: () => (
    <div style={{ display: 'flex', gap: 24, padding: 24 }}>
      <Mini {...card} withQuantity withStock manageStock canEditProduct stock={8} onClick={fn()} />
      <Mini {...card} pId='p2' withQuantity openQuantity ProQuantity={2} withStock manageStock canEditProduct stock={8} onClick={fn()} />
      <Mini {...card} pId='p3' withQuantity onClick={fn()} />
      <div style={{ width: 170 }}><Mini {...card} pId='p4' fluid height={210} withQuantity withStock manageStock canEditProduct stock={8} onClick={fn()} /></div>
      <div style={{ width: 210 }}><Mini {...card} pId='p5' variant='catalog' priceLabel='$ 17.000,40' sku='HAM-1' onAdd={fn()} onClick={fn()} /></div>
    </div>
  )
}

export const StoreCard: StoryObj = {
  render: () => (
    <div style={{ width: 640, padding: 40 }}>
      <Store food={{ ...card, ProPrice: 17000 }} isVisible image={<img alt='' src={IMAGES[0]} />} onClick={fn()} />
    </div>
  )
}

const Thumbnail: React.FC<{ size: number }> = ({ size }) => {
  const gallery = useHoverGallery({ entityType: 'EXTRA', entityId: 'x1', cover: IMAGES[0] })
  return (
    <div {...gallery.hostProps} style={{ width: size, height: size, borderRadius: 8, overflow: 'hidden', margin: 24 }}>
      <HoverGallery alt='Queso' controls='mini' gallery={gallery}>
        <img alt='Queso' src={IMAGES[0]} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </HoverGallery>
    </div>
  )
}

/** Miniaturas de un extra (56 px) y de una categoría (40 px). */
export const Thumbnails: StoryObj = { render: () => <><Thumbnail size={56} /><Thumbnail size={40} /></> }
