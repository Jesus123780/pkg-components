import type { Meta, StoryObj } from '@storybook/react'
import { useId, useState } from 'react'

import { Stepper, type StepperProps } from './index'

const InteractiveStepper = (args: StepperProps) => {
  const [selection, setSelection] = useState(args.active)
  const id = useId()
  const panelIds = args.steps.map((_, index) => `${id}-panel-${index}`)

  return (
    <div>
      <Stepper
        {...args}
        id={id}
        panelIds={panelIds}
        active={selection}
        onClick={index => {
          setSelection(index)
          args.onClick(index)
        }}
      />
      {args.steps.map((step, index) => (
        <div
          key={panelIds[index]}
          id={panelIds[index]}
          role='tabpanel'
          aria-labelledby={`${id}-tab-${index}`}
          hidden={index !== selection}
          tabIndex={0}
        >
          <p>{step}</p>
        </div>
      ))}
    </div>
  )
}

const meta = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Navega por una secuencia de pasos. Mantén el índice `active` sincronizado con el panel visible.\n\n' +
          'Compara las variantes simple, lineal y compacta. Usa `onOver` para la vista previa y `onClick` para confirmar la selección.'
      }
    }
  },
  component: Stepper,
  title: 'molecules/stepper',
  args: {
    active: 0,
    steps: ['Información', 'Permisos', 'Confirmación'],
    onClick: () => undefined
  },
  render: args => (
    <InteractiveStepper key={args.active} {...args} />
  )
} satisfies Meta<typeof Stepper>

export default meta
type Story = StoryObj<typeof meta>

export const Primary: Story = {}
export const StepTwo: Story = { args: { active: 1 } }
export const StepEnd: Story = { args: { active: 2 } }
export const Simple: Story = { args: { mode: 'simple' } }
export const Line: Story = { args: { mode: 'line' } }
export const Compact: Story = { args: { compact: true } }
export const WithBadges: Story = { args: { steps: ['Corregir venta', 'Pendientes', 'Historial'], badges: [null, { count: 3, label: 'correcciones pendientes' }] } }
export const HoverPreview: Story = { args: { onOver: true } }
export const Single: Story = { args: { steps: ['Información'] } }
export const Empty: Story = { args: { steps: [] } }
export const InvalidActive: Story = { args: { active: 99 }, render: args => <Stepper {...args} /> }
export const LongLabels: Story = {
  args: {
    steps: ['Información del establecimiento', 'Configuración avanzada de permisos', 'Confirmación'],
    style: { width: '100%', maxWidth: 360 }
  }
}
export const Mobile: Story = {
  args: { style: { width: '100%', maxWidth: 360 } }
}
export const RTL: Story = {
  render: args => (
    <div dir='rtl'>
      <InteractiveStepper key={args.active} {...args} />
    </div>
  )
}
