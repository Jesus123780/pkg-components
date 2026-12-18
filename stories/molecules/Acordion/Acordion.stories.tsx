import type { Meta, StoryObj } from '@storybook/react'
import { expect, fn, userEvent, within } from '@storybook/test'
import React, { useState } from 'react'
import { Options, type OptionsProps } from '.'

function Disclosure (props: OptionsProps) {
  const [open, setOpen] = useState(props.active === true)
  return (
    <Options {...props} active={open} handleClick={index => {
      props.handleClick(index)
      setOpen(previous => !previous)
    }} />
  )
}

const meta = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Agrupa información que el usuario puede consultar sin salir de la vista. El padre controla `active` y recibe el índice en `handleClick`.\n\n' +
          'Abre el pedido y compara **Nested** con **Disabled**. Usa `endAdornment` para mostrar un total junto al título sin abrir el panel.'
      }
    }
  },
  component: Options,
  title: 'molecules/Acordion',
  args: {
    label: 'Productos del pedido',
    icon: 'IconShopping',
    children: <p>Bandeja 3 carnes · 1 unidad</p>,
    handleClick: fn()
  },
  render: args => <Disclosure key={String(args.active)} {...args} />
} satisfies Meta<typeof Options>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const OpenWithAdornment: Story = {
  args: { active: true, endAdornment: <span>1 unidad</span> }
}

export const WithoutIcon: Story = {
  args: { icon: 'none', label: 'Información administrativa' }
}

export const Narrow: Story = {
  args: {
    density: 'compact',
    variant: 'ghost',
    active: true,
    label: 'Información administrativa y referencias del comprobante de pago',
    endAdornment: <span>Pago confirmado</span>
  },
  decorators: [Story => <div style={{ maxInlineSize: 280 }}><Story /></div>]
}

export const Nested: Story = {
  args: {
    active: true,
    motion: false,
    children: (
      <Disclosure label='Ver desglose' icon='none' density='compact' variant='ghost' handleClick={fn()}>
        <a href='#reference'>Referencia del comprobante</a>
      </Disclosure>
    )
  }
}

function DynamicContent (props: OptionsProps) {
  const [count, setCount] = useState(1)
  return (
    <Disclosure {...props}>
      <button type='button' onClick={() => setCount(previous => previous + 1)}>Agregar referencia</button>
      {Array.from({ length: count }, (_, index) => <p key={index}>Referencia {index + 1}</p>)}
    </Disclosure>
  )
}

export const Dynamic: Story = {
  args: { active: true, variant: 'bordered' },
  render: args => <DynamicContent {...args} />
}

export const Disabled: Story = {
  args: { disabled: true }
}

export const Navigation: Story = {
  args: {
    active: true,
    label: 'Inventario',
    icon: 'IconBox',
    variant: 'navigation',
    hasActiveChild: true,
    children: <a href='#inventory'>Productos</a>
  }
}

export const WithoutMotion: Story = {
  args: { motion: false }
}

export const RapidToggle: Story = {
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('button', { name: 'Productos del pedido' })
    for (const expanded of ['true', 'false', 'true']) {
      await userEvent.click(trigger, { delay: 0 })
      await expect(trigger).toHaveAttribute('aria-expanded', expanded)
    }
  }
}
