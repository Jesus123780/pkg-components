import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'

import { RippleButton } from './index'

const DESCRIPTION = `
Botón con efecto de onda (ripple) desde el punto de pulsación. Botón principal heredado de las pantallas de registro y cobro; para botones nuevos prefiere \`Button\`.

## Comportamiento
- \`ripple\` (activo por defecto) dibuja la onda con \`rippleColor\` durante \`rippleDuration\` ms (100–2000, por defecto 650). Con \`prefers-reduced-motion\` la onda se omite.
- \`loading\`: muestra el indicador, bloquea el clic, marca \`aria-busy\` y anuncia \`loadingLabel\` a lectores de pantalla.
- \`disabled\`: botón nativo deshabilitado.
- \`type\`: \`button\` por defecto (no envía formularios); usa \`submit\` dentro de un \`form\`.

## Apariencia
- \`fullWidth\` (por defecto \`true\`) ocupa todo el ancho; \`false\` se ajusta al contenido; \`widthButton\` fija un ancho.
- Overrides en línea: \`bgColor\`, \`color\`, \`radius\`, \`padding\`, \`height\`, \`margin\`, \`border\`, \`family\`. Usa tokens (\`getGlobalStyle\`) en lugar de colores sueltos.
- \`label\` o \`children\` como contenido. \`active\` se refleja como \`data-active\` para estilos externos; \`standard\` se conserva por compatibilidad.
`

const meta = {
  title: 'Components/Buttons/RippleButton',
  component: RippleButton,
  tags: ['autodocs'],
  parameters: {
    actions: { argTypesRegex: '^on[A-Z].*' },
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } }
  },
  args: {
    label: 'Continuar',
    type: 'button',
    loading: false,
    disabled: false,
    ripple: true,
    rippleDuration: 650,
    fullWidth: true
  },
  argTypes: {
    label: { control: 'text' },
    loading: { control: 'boolean' },
    disabled: { control: 'boolean' },
    ripple: { control: 'boolean' },
    rippleDuration: {
      control: { type: 'number', min: 100, max: 2000, step: 50 }
    },
    rippleColor: { control: 'color' },
    fullWidth: { control: 'boolean' },
    bgColor: { control: 'color' },
    color: { control: 'color' },
    radius: { control: 'text' },
    padding: { control: 'text' },
    height: { control: 'text' },
    margin: { control: 'text' },
    border: { control: 'text' },
    family: { control: 'text' },
    loadingLabel: { control: 'text' },
    active: { control: 'text' },
    standard: { control: 'boolean' }
  }
} satisfies Meta<typeof RippleButton>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const WithChildren: Story = {
  args: {
    label: 'Comprar',
    children: <strong aria-hidden="true"> ↗</strong>,
    radius: '8px'
  }
}

export const Loading: Story = {
  args: {
    label: 'Guardando cambios',
    loading: true,
    loadingLabel: 'Guardando, por favor espera…'
  }
}

export const Disabled: Story = {
  args: {
    label: 'No disponible',
    disabled: true
  }
}

export const CustomAppearance: Story = {
  args: {
    label: 'Confirmar pago',
    bgColor: '#202938',
    color: '#ffffff',
    radius: '12px',
    border: '1px solid #3b4658',
    padding: '0.9rem 1.4rem',
    height: '52px',
    rippleColor: 'rgba(255, 255, 255, 0.52)'
  }
}

export const WithoutRipple: Story = {
  args: {
    label: 'Sin animación ripple',
    ripple: false
  }
}

export const ContentWidth: Story = {
  args: {
    label: 'Ancho según el contenido',
    fullWidth: false,
    radius: '8px',
    padding: '0.8rem 1.25rem'
  }
}

/** `type='submit'` dentro de un formulario. */
export const SubmitInForm: Story = {
  args: { type: 'submit', label: 'Registrar venta', fullWidth: false },
  render: (args) => (
    <form onSubmit={(event) => { event.preventDefault() }} style={{ display: 'grid', gap: 8, width: 260 }}>
      <input aria-label='Monto recibido' placeholder='Monto recibido' style={{ padding: 8 }} />
      <RippleButton {...args} />
    </form>
  )
}

/** `widthButton` fija un ancho explícito. */
export const FixedWidth: Story = { args: { fullWidth: false, widthButton: 180, label: 'Cobrar' } }

/** Onda lenta y de color propio. */
export const SlowColoredRipple: Story = { args: { rippleDuration: 1600, rippleColor: 'rgba(255, 255, 255, 0.6)', label: 'Mantén pulsado para ver la onda' } }
