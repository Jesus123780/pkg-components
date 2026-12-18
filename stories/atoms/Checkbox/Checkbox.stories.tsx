import React, { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { CheckboxCube } from './index'

const DESCRIPTION = `
Casilla de verificación con etiqueta. El \`<input type="checkbox">\` nativo queda invisible encima de la caja dibujada, así que el clic, el teclado (Espacio) y los lectores de pantalla funcionan como en una casilla nativa; el foco de teclado se dibuja sobre la caja.

## Uso
- Componente **controlado**: pasa \`checked\` y actualízalo en \`onChange(event, id)\`. El segundo argumento es el \`id\` recibido, útil en listas.
- \`id\` es obligatorio cuando hay varias casillas: la etiqueta se asocia con \`checkbox-{id}\`.
- \`label\` acepta texto o nodos (enlaces a términos, por ejemplo). Sin etiqueta la caja se centra (celdas de tabla) y debes dar nombre accesible por contexto.

## Variantes
- \`size\`: \`md\` (por defecto) o \`sm\` (compacta para formularios densos y textos legales largos; alinea la caja con la primera línea).
- Color: define \`--checkbox-color\` en un contenedor (el front lo usa en la matriz de permisos y en el formulario de proveedores). Por defecto, verde de éxito.

## Estados
- \`disabled\`: texto gris y casilla no interactiva.
- \`indeterminate\` se acepta pero **no tiene efecto visual** todavía.
`

const meta: Meta<typeof CheckboxCube> = {
  title: 'atoms/CheckboxCube',
  component: CheckboxCube,
  tags: ['autodocs'],
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
  args: { id: 'terms', label: 'Acepto los términos', checked: false, size: 'md', disabled: false },
  argTypes: {
    checked: { control: 'boolean', description: 'Estado controlado.' },
    label: { control: 'text', description: 'Texto o nodo de la etiqueta.' },
    size: { control: 'inline-radio', options: ['md', 'sm'], table: { defaultValue: { summary: 'md' } } },
    disabled: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    indeterminate: { control: 'boolean', description: 'Sin efecto visual actualmente.' },
    id: { control: 'text', description: 'Asocia la etiqueta (`checkbox-{id}`) y se devuelve en `onChange`.' },
    name: { control: 'text', description: 'Nombre del campo en formularios.' },
    className: { control: 'text' },
    onChange: { action: 'onChange', description: '`(event, id) => void`' }
  }
}
export default meta
type Story = StoryObj<typeof CheckboxCube>

/** Controlado: el estado vive en el padre. */
export const Default: Story = {
  render: function Render (args) {
    const [checked, setChecked] = useState(args.checked)
    return <CheckboxCube {...args} checked={checked} onChange={(event, id) => { setChecked(event.target.checked); args.onChange(event, id) }} />
  }
}

export const Checked: Story = { args: { checked: true, label: 'Enviar comprobante por WhatsApp' } }

export const Disabled: Story = { args: { disabled: true, label: 'Facturación electrónica (no disponible)' } }

export const DisabledChecked: Story = { args: { disabled: true, checked: true, label: 'Impuesto incluido en el precio' } }

/** `size='sm'`: caja compacta alineada con la primera línea de un texto largo. */
export const SmallWithLongLabel: Story = {
  args: {
    size: 'sm',
    label: 'Autorizo el tratamiento de mis datos personales conforme a la política de privacidad, incluido el envío de comunicaciones sobre pedidos y promociones.'
  },
  decorators: [(StoryFn) => <div style={{ width: 320, fontSize: 13 }}><StoryFn /></div>]
}

/** Etiqueta con enlace. */
export const LabelWithLink: Story = {
  args: { label: <span>Acepto los <a href='#terminos'>términos y condiciones</a></span> }
}

/** Sin etiqueta: la caja se centra (p. ej. dentro de una celda de tabla). */
export const WithoutLabel: Story = { args: { label: undefined, checked: true } }

/** `--checkbox-color` en el contenedor cambia el color de la caja. */
export const CustomColor: Story = {
  args: { checked: true, label: 'Ver reportes' },
  decorators: [(StoryFn) => <div style={{ ['--checkbox-color' as string]: 'var(--color-primary-red-dark, #b0141f)' }}><StoryFn /></div>]
}

/** Lista con `id` por fila: `onChange` devuelve el id de la fila. */
export const List: Story = {
  render: function Render () {
    const options = [{ id: 'cash', label: 'Efectivo' }, { id: 'card', label: 'Tarjeta' }, { id: 'transfer', label: 'Transferencia' }]
    const [selected, setSelected] = useState<string[]>(['cash'])
    return (
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend style={{ fontSize: 14, fontWeight: 600 }}>Métodos de pago</legend>
        {options.map((option) => (
          <CheckboxCube
            key={option.id}
            id={option.id}
            name='methods'
            label={option.label}
            checked={selected.includes(option.id)}
            onChange={(event, id) => {
              setSelected((current) => event.target.checked ? [...current, id] : current.filter((value) => value !== id))
            }}
          />
        ))}
        <p style={{ fontSize: 12 }}>Seleccionados: {selected.join(', ')}</p>
      </fieldset>
    )
  }
}

/** Seleccionar todo: la casilla superior controla las demás. */
export const SelectAll: Story = {
  render: function Render () {
    const rows = ['Pedido T-101', 'Pedido T-102', 'Pedido T-103']
    const [selected, setSelected] = useState<string[]>([])
    const all = selected.length === rows.length
    return (
      <div style={{ display: 'grid', gap: 4 }}>
        <CheckboxCube id='all' size='sm' label={`Seleccionar todo (${selected.length}/${rows.length})`} checked={all} onChange={() => { setSelected(all ? [] : rows) }} />
        {rows.map((row) => (
          <CheckboxCube key={row} id={row} size='sm' label={row} checked={selected.includes(row)} onChange={(event) => {
            setSelected((current) => event.target.checked ? [...current, row] : current.filter((value) => value !== row))
          }} />
        ))}
      </div>
    )
  }
}
