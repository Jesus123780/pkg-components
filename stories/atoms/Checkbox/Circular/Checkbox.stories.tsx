import React, { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { Checkbox } from './index'

const DESCRIPTION = `
Casilla de verificación **circular** (selección tipo «radio» visual, pero con semántica de checkbox). Usa un \`<input type="checkbox">\` real asociado a su etiqueta, así que funciona con clic, teclado y lectores de pantalla.

- Controlado: pasa \`checked\` y actualízalo en \`onChange(event, id)\`.
- \`id\`: asocia la etiqueta (\`checkbox-{id}\`); obligatorio si hay varias en la pantalla.
- \`indeterminate\`: se sincroniza con la propiedad nativa del input (lectores de pantalla anuncian «mixto»).
- \`disabled\`: texto en \`--color-text-inactive\`.
- \`className\` se aplica a la etiqueta.
- \`hideLabel\` está declarado pero no tiene efecto (se reenvía al \`span\`); para ocultar el texto usa una clase visualmente oculta en \`label\`.
- Para casillas cuadradas usa \`CheckboxCube\`.
`

const meta: Meta<typeof Checkbox> = {
  title: 'atoms/Checkbox/circular',
  component: Checkbox,
  tags: ['autodocs'],
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
  args: { checked: false, disabled: false, indeterminate: false, id: 'checkbox1', label: 'Recordar este dispositivo' },
  argTypes: {
    checked: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    disabled: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    indeterminate: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    id: { control: 'text' },
    label: { control: 'text' },
    name: { control: 'text' },
    className: { control: 'text' },
    hideLabel: { control: false, description: 'Sin efecto actualmente.' },
    onChange: { action: 'onChange', description: '`(event, id) => void`' }
  }
}

export default meta
type Story = StoryObj<typeof Checkbox>

export const Default: Story = {
  render: function Render (args) {
    const [checked, setChecked] = useState(args.checked)
    return <Checkbox {...args} checked={checked} onChange={(event, id) => { setChecked(event.target.checked); args.onChange?.(event, id) }} />
  }
}

export const Checked: Story = { args: { checked: true } }

export const Disabled: Story = { args: { disabled: true } }

export const DisabledChecked: Story = { args: { disabled: true, checked: true } }

/** Estado mixto nativo (p. ej. «seleccionar todo» parcial). */
export const Indeterminate: Story = { args: { indeterminate: true, label: 'Todos los productos (parcial)' } }

/** Selección de opciones de un producto. */
export const OptionList: Story = {
  render: function Render () {
    const extras = [{ id: 'cheese', label: 'Queso extra' }, { id: 'bacon', label: 'Tocineta' }, { id: 'onion', label: 'Cebolla caramelizada' }]
    const [selected, setSelected] = useState<string[]>(['cheese'])
    return (
      <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 8 }}>
        <legend style={{ fontWeight: 600, marginBottom: 8 }}>Adiciones</legend>
        {extras.map((extra) => (
          <Checkbox
            key={extra.id}
            id={extra.id}
            label={extra.label}
            checked={selected.includes(extra.id)}
            onChange={(event, id) => { setSelected((current) => event.target.checked ? [...current, id] : current.filter((value) => value !== id)) }}
          />
        ))}
      </fieldset>
    )
  }
}
