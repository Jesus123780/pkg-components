import type { Meta, StoryObj } from '@storybook/react'
import React, { useEffect, useState } from 'react'

import { RainbowBorder, type RainbowIntensity, type RainbowVariant, useRainbowBorder } from './index'

const meta: Meta<typeof RainbowBorder> = {
  component: RainbowBorder,
  title: 'atoms/RainbowBorder',
  argTypes: {
    variant: { control: 'inline-radio', options: ['selection', 'processing', 'success'] },
    intensity: { control: 'inline-radio', options: ['subtle', 'medium', 'vivid'] },
    duration: { control: { type: 'range', min: 600, max: 4000, step: 50 } },
    thickness: { control: { type: 'range', min: 1, max: 2, step: 0.5 } },
    trigger: { control: 'number' },
    sparkles: { control: 'boolean' },
    sparkleCount: { control: { type: 'range', min: 0, max: 12, step: 1 } },
    sparkleIntensity: { control: 'inline-radio', options: ['subtle', 'medium', 'vivid'] }
  },
  args: { active: true, variant: 'selection', intensity: 'subtle', thickness: 1.5, radius: '14px', sparkles: true }
}

export default meta
type Story = StoryObj<typeof RainbowBorder>

const surface = (dark: boolean): React.CSSProperties => ({
  display: 'grid',
  gap: 24,
  padding: 32,
  borderRadius: 16,
  background: dark ? '#0f1115' : '#f6f7f9',
  color: dark ? '#e8e8ea' : '#282828'
})
const cardStyle = (dark: boolean): React.CSSProperties => ({
  display: 'grid',
  gap: 6,
  width: 320,
  padding: 16,
  borderRadius: 14,
  border: `1px solid ${dark ? '#2a2d34' : '#e5e5e5'}`,
  background: dark ? '#1a1c21' : '#fff'
})

/** Every control: variant, speed, intensity, stroke. For success, change `trigger` (or toggle `active`) to replay. */
export const Playground: Story = {
  render: args => (
    <div style={surface(false)}>
      <RainbowBorder {...args} style={{ width: 320, padding: 16, background: '#fff', border: '1px solid #e5e5e5' }} edge="1px">
        <strong>Pedido #1048</strong>
        <p style={{ margin: 0, fontSize: 13, color: '#666' }}>Mesa 4 · 3 productos</p>
      </RainbowBorder>
    </div>
  )
}

/** Hook on an existing card: select → process → complete, as in the board. Light and dark. */
function OrderCardDemo ({ dark, intensity }: { dark: boolean, intensity: RainbowIntensity }) {
  const [step, setStep] = useState<'idle' | 'selected' | 'processing' | 'done' | 'error'>('idle')
  const [event, setEvent] = useState(0)
  const variant: RainbowVariant = step === 'processing' ? 'processing' : step === 'done' ? 'success' : 'selection'
  const { props } = useRainbowBorder({
    active: step === 'selected' || step === 'processing' || step === 'done',
    variant,
    trigger: step === 'done' ? event : null,
    intensity,
    radius: '14px',
    sparkles: true
  })
  useEffect(() => {
    if (step !== 'processing') return
    const timer = window.setTimeout(() => { setEvent(e => e + 1); setStep('done') }, 2600)
    return () => window.clearTimeout(timer)
  }, [step])

  return (
    <div data-theme={dark ? 'dark' : 'light'} style={surface(dark)}>
      <article
        {...props}
        aria-busy={step === 'processing'}
        tabIndex={0}
        style={{ ...cardStyle(dark), ...props.style, ...(step === 'error' ? { borderColor: '#EE0000' } : {}) }}
        onClick={() => setStep(s => (s === 'selected' ? 'idle' : 'selected'))}
      >
        <strong>Pedido #1048</strong>
        <span style={{ fontSize: 13, opacity: 0.7 }}>Mesa 4 · 3 productos</span>
        <span style={{ fontSize: 12 }}>
          {{ idle: 'Pendiente', selected: 'Seleccionado', processing: 'Actualizando…', done: 'Listo para entregar', error: 'No se pudo actualizar' }[step]}
        </span>
      </article>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" onClick={() => setStep('selected')}>Seleccionar</button>
        <button type="button" onClick={() => setStep('processing')}>Procesar</button>
        <button type="button" onClick={() => { setEvent(e => e + 1); setStep('done') }}>Completar</button>
        <button type="button" onClick={() => setStep('error')}>Error</button>
        <button type="button" onClick={() => setStep('idle')}>Quitar</button>
      </div>
    </div>
  )
}

export const OrderCardFlow: StoryObj<{ intensity: RainbowIntensity }> = {
  args: { intensity: 'medium' },
  argTypes: { intensity: { control: 'inline-radio', options: ['subtle', 'medium', 'vivid'] } },
  render: ({ intensity }) => (
    <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
      <OrderCardDemo dark={false} intensity={intensity} />
      <OrderCardDemo dark intensity={intensity} />
    </div>
  )
}

/** Horizontal, vertical and square hosts keep their own radius; the glow follows the curve. */
export const Shapes: Story = {
  args: { variant: 'processing', intensity: 'medium' },
  render: args => (
    <div style={{ ...surface(false), display: 'flex', alignItems: 'center', gap: 40 }}>
      <RainbowBorder {...args} radius="12px" style={{ width: 280, height: 90, background: '#fff' }}><span /></RainbowBorder>
      <RainbowBorder {...args} radius="18px" style={{ width: 110, height: 220, background: '#fff' }}><span /></RainbowBorder>
      <RainbowBorder {...args} radius="999px" style={{ width: 140, height: 140, background: '#fff' }}><span /></RainbowBorder>
      <RainbowBorder {...args} radius="8px" style={{ width: 140, height: 140, background: '#fff' }}><span /></RainbowBorder>
    </div>
  )
}

/** Performance check: many hosts at once; only the active ones paint (inactive hosts have no pseudo-elements). */
export const ManyCards: StoryObj<{ processing: number }> = {
  args: { processing: 12 },
  argTypes: { processing: { control: { type: 'range', min: 0, max: 48, step: 1 } } },
  render: ({ processing }) => (
    <div style={{ ...surface(false), gridTemplateColumns: 'repeat(6, 160px)' }}>
      {Array.from({ length: 48 }, (_, i) => (
        <RainbowBorder key={i} active={i < processing} variant="processing" radius="10px" style={{ height: 72, padding: 10, background: '#fff', border: '1px solid #e5e5e5' }} edge="1px">
          <span style={{ fontSize: 12 }}>#{1000 + i}</span>
        </RainbowBorder>
      ))}
    </div>
  )
}
