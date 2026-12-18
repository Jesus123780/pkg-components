import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { Marquee } from './index'

const DESCRIPTION = `
Cinta de desplazamiento horizontal continuo (avisos, promociones, logos de aliados). Duplica el contenido para que el bucle no tenga cortes; la copia está oculta a lectores de pantalla.

- \`speed\`: píxeles por segundo (por defecto 20).
- \`direction\`: \`left\` (por defecto) o \`right\`.
- \`loop\`: número de vueltas; \`0\` (por defecto) = infinito. Al terminar llama a \`onFinish\`; en cada vuelta, a \`onCycleComplete\`.
- \`play\`: pausa/reanuda desde fuera. \`pauseOnHover\` y \`pauseOnClick\` permiten leer el contenido.
- \`delay\`: segundos antes de empezar.
- \`gradient\` (por defecto activo): difumina los bordes con \`gradientColor\` (RGB, \`[255, 255, 255]\`) y \`gradientWidth\` (px o CSS, 200).
- Accesibilidad: el movimiento continuo distrae; activa \`pauseOnHover\` y no pongas información crítica solo aquí.
`

const items = ['Envío gratis desde $50.000', 'Paga con QR o tarjeta', 'Nuevo menú de temporada', 'Abierto hasta las 11 p. m.']
const content = (
  <>
    {items.map((item) => (
      <span key={item} style={{ marginInline: 24, fontSize: 14, whiteSpace: 'nowrap' }}>{item}</span>
    ))}
  </>
)

const meta: Meta<typeof Marquee> = {
  title: 'atoms/Marquee',
  component: Marquee,
  tags: ['autodocs'],
  parameters: { docs: { description: { component: DESCRIPTION } } },
  args: { children: content, speed: 40, pauseOnHover: true, gradient: true, gradientWidth: 80 },
  argTypes: {
    children: { control: false },
    speed: { control: { type: 'range', min: 5, max: 200, step: 5 }, description: 'px/s.', table: { defaultValue: { summary: '20' } } },
    direction: { control: 'inline-radio', options: ['left', 'right'], table: { defaultValue: { summary: 'left' } } },
    loop: { control: 'number', description: 'Vueltas; 0 = infinito.', table: { defaultValue: { summary: '0' } } },
    delay: { control: 'number', description: 'Segundos antes de empezar.', table: { defaultValue: { summary: '0' } } },
    play: { control: 'boolean', table: { defaultValue: { summary: 'true' } } },
    pauseOnHover: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    pauseOnClick: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    gradient: { control: 'boolean', table: { defaultValue: { summary: 'true' } } },
    gradientColor: { control: 'object', description: 'RGB `[r, g, b]`.', table: { defaultValue: { summary: '[255, 255, 255]' } } },
    gradientWidth: { control: 'number', table: { defaultValue: { summary: '200' } } },
    onCycleComplete: { action: 'onCycleComplete' },
    onFinish: { action: 'onFinish' },
    style: { control: 'object' },
    className: { control: 'text' }
  },
  decorators: [(StoryFn) => <div style={{ width: 520, border: '1px solid #eee', borderRadius: 8, padding: '10px 0' }}><StoryFn /></div>]
}

export default meta
type Story = StoryObj<typeof Marquee>

export const Default: Story = {}

export const RightDirection: Story = { args: { direction: 'right' } }

export const Fast: Story = { args: { speed: 120 } }

/** Pausada desde fuera con `play={false}`. */
export const Paused: Story = { args: { play: false } }

/** Clic para pausar/reanudar. */
export const PauseOnClick: Story = { args: { pauseOnHover: false, pauseOnClick: true } }

/** Sin degradado en los bordes. */
export const WithoutGradient: Story = { args: { gradient: false } }

/** Fondo oscuro: el degradado debe usar el mismo color de fondo. */
export const DarkBackground: Story = {
  args: { gradientColor: [38, 38, 38], children: <span style={{ color: '#fff', fontSize: 14, marginInline: 24 }}>Promoción: 2x1 en bebidas los viernes</span> },
  decorators: [(StoryFn) => <div style={{ width: 520, background: '#262626', borderRadius: 8, padding: '10px 0' }}><StoryFn /></div>]
}

/** Tres vueltas y se detiene (`onFinish`). */
export const LimitedLoops: Story = { args: { loop: 3, speed: 120 } }

/** Empieza tras 2 s. */
export const Delayed: Story = { args: { delay: 2 } }
