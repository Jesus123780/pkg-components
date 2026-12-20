import type { Meta, StoryObj } from '@storybook/react'
import { AmountInput } from './index'

const meta: Meta<typeof AmountInput> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Campo para introducir importes. Usa una etiqueta que indique qué valor se solicita, por ejemplo «Importe recibido».\n\n' +
          'Prueba un importe con decimales y luego borra el campo. Distingue el estado vacío de un cero al validar el formulario.'
      }
    }
  },
  component: AmountInput,
  title: 'organisms/AmountInput',
  args: {
  }
}

export default meta

type Story = StoryObj<typeof AmountInput>

export const AmountInputPrimary: Story = {
  args: {
    label: 'Importe recibido'
  }
}

/** Densidad compacta: misma altura (44 px) que InputHooks y NewSelect compactos; rótulos largos con «…». */
export const AmountInputCompact: Story = {
  args: {
    label: 'Precio de venta (precio final)',
    density: 'compact'
  }
}

/** Etiqueta flotante: vacío en reposo, arriba con foco o valor (0 incluido); placeholder solo arriba. */
export const FloatingLabelStates: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 16, maxWidth: 360 }}>
      <AmountInput id='am-empty' label='Precio de venta' name='empty' />
      <AmountInput defaultValue={0} id='am-zero' label='Precio con cero' name='zero' />
      <AmountInput aria-invalid defaultValue={500} id='am-error' label='Precio anterior (descuento)' name='error' />
      <AmountInput disabled id='am-disabled' label='Deshabilitado' name='disabled' />
      <AmountInput density='compact' id='am-compact' label='Compacto' name='compact' />
      <AmountInput density='compact' id='am-compact-long' label='Precio de venta (precio final)' name='compactLong' />
    </div>
  )
}
