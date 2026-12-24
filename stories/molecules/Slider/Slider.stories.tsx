import React from 'react'
import { type Meta, type StoryObj } from '@storybook/react'
import { Carousel } from './index'

export default {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Distribuye los hijos en una secuencia de diapositivas. Define la cantidad visible en `slidesPerView` y la distancia entre elementos en `spaceBetween`.\n\n' +
          'Compara los ejemplos con flechas, paginación y barra de desplazamiento. Usa `breakpoints` para ajustar la cantidad visible al ancho disponible.'
      }
    }
  },
  title: 'molecules/Carousel',
  component: Carousel
} as Meta<typeof Carousel>

type Story = StoryObj<typeof Carousel>

const slides = Array.from({ length: 12 }, (_, index) => (
  <div key={index} style={{ height: '200px', minWidth: '180px', background: '#f2f2f2', borderRadius: 8, padding: 16 }}>
    Slide {index + 1}
  </div>
))

export const MainCarousel: Story = (args: any) => (
  <Carousel {...args}>
    {slides}
  </Carousel>
)

MainCarousel.args = {}

export const WithNavigation: Story = (args: any) => (
  <Carousel {...args} navigation>
    {slides}
  </Carousel>
)

WithNavigation.args = {}

export const WithPagination: Story = (args: any) => (
  <Carousel {...args} pagination>
    {slides}
  </Carousel>
)

WithPagination.args = {}

export const WithScrollbar: Story = (args: any) => (
  <Carousel {...args} scrollbar>
    {slides}
  </Carousel>
)

WithScrollbar.args = {}

export const ThreePerView: Story = (args: any) => (
  <Carousel {...args}>
    {slides}
  </Carousel>
)

ThreePerView.args = { slidesPerView: 3, spaceBetween: 16 }
