import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import DEFAULTBANNER from '../../../public/Images/DEFAULTBANNER.png'
import { Image } from './index'

/** Vite resuelve el PNG a una URL; Next.js a `{ src }`. */
const banner: string = typeof DEFAULTBANNER === 'string' ? DEFAULTBANNER : DEFAULTBANNER?.src

const DESCRIPTION = `
Imagen simple (\`<img>\` nativo) para logos, miniaturas e ilustraciones que no necesitan la optimización de \`next/image\`.

- \`alt\` es obligatorio en la práctica: describe el contenido («Logo de la tienda»). Para imágenes decorativas pasa \`alt=''\` para que los lectores de pantalla la ignoren.
- \`width\` / \`height\` se pasan como atributos HTML (números en px como texto). Indícalos siempre para reservar el espacio y evitar saltos al cargar.
- Para recortes, bordes o ajuste (\`object-fit\`) usa \`className\`.
- Fotos de productos y banners grandes: prefiere \`next/image\` (carga diferida y tamaños responsivos).
`

const meta: Meta<typeof Image> = {
  title: 'atoms/Image',
  component: Image,
  tags: ['autodocs'],
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
  args: { src: banner, alt: 'Banner de la tienda', width: '240', height: '135' },
  argTypes: {
    src: { control: 'text', description: 'URL de la imagen.' },
    alt: { control: 'text', description: 'Texto alternativo; `""` si es decorativa.' },
    width: { control: 'text', description: 'Ancho en px (atributo HTML).' },
    height: { control: 'text', description: 'Alto en px (atributo HTML).' },
    className: { control: 'text', description: 'Clases para recorte, borde u `object-fit`.' }
  }
}

export default meta
type Story = StoryObj<typeof Image>

export const Primary: Story = {}

/** Miniatura cuadrada redondeada mediante `className` (aquí con estilo en línea vía envoltorio). */
export const Thumbnail: Story = {
  args: { width: '64', height: '64', alt: 'Miniatura del producto' },
  decorators: [(StoryFn) => <div style={{ borderRadius: 12, overflow: 'hidden', lineHeight: 0 }}><StoryFn /></div>]
}

/** Decorativa: `alt=''` la oculta a lectores de pantalla. */
export const Decorative: Story = { args: { alt: '', width: '120', height: '68' } }

/** URL rota: el navegador muestra el `alt`, por eso debe ser descriptivo. */
export const BrokenSource: Story = { args: { src: '/no-existe.png', alt: 'Logo de la tienda' } }

/** Tamaños habituales. */
export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16 }}>
      {[['48', '27'], ['120', '68'], ['240', '135']].map(([width, height]) => (
        <Image key={width} {...args} width={width} height={height} />
      ))}
    </div>
  )
}
