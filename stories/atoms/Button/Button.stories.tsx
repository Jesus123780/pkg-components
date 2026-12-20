import React, { useState } from 'react'
import { type Meta, type StoryObj } from '@storybook/react'
import { Button } from './index'

const DESCRIPTION = `
Botón base del design system. Renderiza un \`<button>\` nativo; cualquier atributo extra (\`aria-*\`, \`data-*\`, \`form\`, \`name\`…) se reenvía tal cual.

## Jerarquía
- **Primario** (\`primary\`): fondo rojo y texto blanco. Una sola acción principal por vista o diálogo (Guardar, Cobrar, Confirmar).
- **Secundario** (por defecto): fondo blanco, borde y texto rojo. Acciones alternativas (Cancelar, Volver, Exportar).
- **Texto** (\`border='none'\`): sin fondo, borde ni relleno. Acciones de baja prioridad dentro de tarjetas o filas.
- **Destructivo** (\`destructive\`): usa el tono de peligro para acciones como anular o eliminar. Combínalo con \`primary\` al confirmar.

## Tipo
- Pasa siempre \`type\`: \`'button'\` para acciones y \`'submit'\` solo para enviar formularios.
- El valor por defecto es \`''\`, que el navegador interpreta como \`submit\`: dentro de un \`<form>\` un botón sin \`type\` envía el formulario.

## Estados
- \`loading\`: muestra un spinner centrado y oculta el contenido conservando el ancho, así el botón no salta. **No deshabilita**: combínalo con \`disabled\` para evitar dobles envíos (\`loading={saving} disabled={saving}\`).
- \`disabled\`: fondo rosa claro; usa el atributo nativo, así que no recibe foco ni clics.

## Íconos
- \`iconName\` (nombre del catálogo de \`Icon\`), \`iconPosition\` (\`'left'\` | \`'right'\`) e \`iconSize\`.
- El ícono toma blanco en primario y rojo en secundario; se oculta mientras \`loading\`.
- Botón solo con ícono: pasa \`title\`, que también se usa como \`aria-label\`.

## Tamaño y forma
- \`size\`: \`'small'\` (32 px), \`'medium'\` (40 px), \`'large'\` (48 px). Sin \`size\` el relleno es \`10px 20px\`.
- \`width\` (p. ej. \`'100%'\` en formularios móviles), \`padding\`, \`fontSize\` y \`borderRadius\` sobrescriben los valores por defecto.
- \`border\`: \`'gray'\` (borde gris neutro) o \`'none'\` (botón de texto). \`color\`: \`'white'\` | \`'black'\`; solo se aplica junto con \`border\`.
- \`styles\`: estilos en línea que se mezclan al final; \`styles.justifyContent\` alinea el contenido (por defecto \`space-around\`).

## Accesibilidad
- \`title\` se usa como tooltip y como \`aria-label\`: si lo pasas, debe describir la acción (reemplaza el texto visible para lectores de pantalla).
- Botones de alternar: pasa \`aria-pressed\`.
- Foco nativo del \`<button>\`; no envuelvas el botón en otro elemento clicable.
`

const meta: Meta<typeof Button> = {
  title: 'atoms/Button',
  component: Button,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } }
  },
  argTypes: {
    children: { control: 'text', description: 'Contenido del botón.' },
    primary: { control: 'boolean', description: 'Acción principal: fondo rojo y texto blanco.', table: { category: 'Jerarquía', defaultValue: { summary: 'false' } } },
    destructive: { control: 'boolean', description: 'Tono de peligro para acciones destructivas.', table: { category: 'Jerarquía', defaultValue: { summary: 'false' } } },
    border: { control: 'select', options: [undefined, 'gray', 'none'], description: '`gray`: borde neutro. `none`: botón de texto sin fondo ni relleno.', table: { category: 'Jerarquía' } },
    color: { control: 'select', options: [undefined, 'white', 'black'], description: 'Color del texto; solo se aplica junto con `border`.', table: { category: 'Jerarquía' } },
    type: { control: 'select', options: ['button', 'submit', 'reset'], description: 'Tipo nativo. Por defecto `""`, que equivale a `submit` dentro de un formulario.', table: { category: 'Comportamiento' } },
    onClick: { action: 'onClick', table: { category: 'Comportamiento' } },
    disabled: { control: 'boolean', description: 'Deshabilita el botón (atributo nativo).', table: { category: 'Estados' } },
    loading: { control: 'boolean', description: 'Spinner y contenido oculto conservando el ancho. No deshabilita.', table: { category: 'Estados', defaultValue: { summary: 'false' } } },
    iconName: { control: 'text', description: 'Nombre del ícono del catálogo `Icon`.', table: { category: 'Ícono' } },
    iconPosition: { control: 'inline-radio', options: ['left', 'right'], table: { category: 'Ícono', defaultValue: { summary: 'left' } } },
    iconSize: { control: 'number', description: 'Por defecto 18 px, o 20/30/40 según `size`.', table: { category: 'Ícono' } },
    size: { control: 'select', options: [undefined, 'small', 'medium', 'large'], table: { category: 'Tamaño y forma' } },
    width: { control: 'text', table: { category: 'Tamaño y forma' } },
    padding: { control: 'text', table: { category: 'Tamaño y forma' } },
    fontSize: { control: 'text', table: { category: 'Tamaño y forma' } },
    borderRadius: { control: 'text', table: { category: 'Tamaño y forma' } },
    styles: { control: 'object', description: 'Estilos en línea; `justifyContent` alinea el contenido.', table: { category: 'Tamaño y forma' } },
    title: { control: 'text', description: 'Tooltip y `aria-label`.', table: { category: 'Accesibilidad' } },
    className: { control: false },
    tabIndex: { control: false }
  }
}

export default meta
type Story = StoryObj<typeof Button>

const row: React.CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }

/* ---------- Jerarquía ---------- */

/** Acción principal de la vista. */
export const Primary: Story = {
  args: { primary: true, type: 'button', children: 'Guardar cambios' }
}

/** Acción alternativa. Es el estilo por defecto. */
export const Secondary: Story = {
  args: { primary: false, type: 'button', children: 'Cancelar' }
}

export const Destructive: Story = {
  args: { destructive: true, type: 'button', children: 'Anular factura' },
  render: args => (
    <div style={row}>
      <Button {...args} border='none' />
      <Button {...args} />
      <Button {...args} primary>Confirmar anulación</Button>
      <Button {...args} primary disabled>Confirmar anulación</Button>
    </div>
  )
}

/** `border='none'`: acción de baja prioridad, sin fondo ni relleno. */
export const TextButton: Story = {
  args: { border: 'none', type: 'button', children: 'Ver detalle' }
}

/** `border='gray'`: borde neutro para acciones que no deben llamar la atención. */
export const NeutralBorder: Story = {
  args: { border: 'gray', color: 'black', type: 'button', children: 'Exportar' }
}

/** Pie de diálogo: secundario a la izquierda, primario a la derecha. */
export const DialogActions: Story = {
  render: () => (
    <div style={row}>
      <Button type='button'>Cancelar</Button>
      <Button type='button' primary>Confirmar</Button>
    </div>
  )
}

/* ---------- Estados ---------- */

/** Spinner centrado; el ancho se conserva. */
export const Loading: Story = {
  args: { primary: true, loading: true, disabled: true, type: 'button', children: 'Guardando' }
}

export const Disabled: Story = {
  args: { primary: true, disabled: true, type: 'button', children: 'Guardar cambios' }
}

/** Patrón recomendado: `loading` y `disabled` ligados al mismo estado para evitar dobles envíos. */
export const AsyncAction: Story = {
  render: function Render () {
    const [saving, setSaving] = useState(false)
    return (
      <Button
        type='button'
        primary
        loading={saving}
        disabled={saving}
        onClick={() => {
          setSaving(true)
          setTimeout(() => { setSaving(false) }, 1500)
        }}
      >
        Cobrar venta
      </Button>
    )
  }
}

/* ---------- Íconos ---------- */

export const IconLeft: Story = {
  args: { primary: true, iconName: 'IconPlus', iconPosition: 'left', type: 'button', children: 'Nuevo producto' }
}

export const IconRight: Story = {
  args: { iconName: 'IconArrowUpRight', iconPosition: 'right', type: 'button', children: 'Ver orden' }
}

/** Solo ícono: `title` da el nombre accesible y el tooltip. */
export const IconOnly: Story = {
  args: { border: 'none', iconName: 'IconDelete', title: 'Eliminar producto', type: 'button', padding: '8px' }
}

/* ---------- Tamaño y forma ---------- */

export const Sizes: Story = {
  render: () => (
    <div style={row}>
      <Button type='button' primary size='small'>Pequeño</Button>
      <Button type='button' primary size='medium'>Mediano</Button>
      <Button type='button' primary size='large'>Grande</Button>
    </div>
  )
}

/** `width='100%'`: formularios en pantallas angostas. */
export const FullWidth: Story = {
  args: { primary: true, width: '100%', type: 'button', children: 'Continuar' },
  decorators: [(StoryFn) => <div style={{ width: 320 }}><StoryFn /></div>]
}

/** `styles`, `padding`, `borderRadius`, `fontSize` sobrescriben los valores por defecto. */
export const CustomShape: Story = {
  args: { primary: true, borderRadius: '8px', padding: '6px 12px', fontSize: '14px', styles: { justifyContent: 'flex-start' }, type: 'button', children: 'Compacto' }
}

/* ---------- Formularios y accesibilidad ---------- */

/** `type='submit'` envía el formulario; el resto de botones del formulario deben ser `type='button'`. */
export const SubmitInForm: Story = {
  render: function Render () {
    const [sent, setSent] = useState(0)
    return (
      <form
        style={{ display: 'grid', gap: 12, width: 280 }}
        onSubmit={(event) => { event.preventDefault(); setSent((count) => count + 1) }}
      >
        <input aria-label='Nombre' placeholder='Nombre' style={{ padding: 8 }} />
        <div style={row}>
          <Button type='button'>Limpiar</Button>
          <Button type='submit' primary>Enviar</Button>
        </div>
        <span aria-live='polite' style={{ fontSize: 13 }}>Envíos: {sent}</span>
      </form>
    )
  }
}

/** Botón de alternar: `aria-pressed` expone el estado y `primary` lo muestra. */
export const Toggle: Story = {
  render: function Render () {
    const [active, setActive] = useState(false)
    return (
      <Button type='button' primary={active} aria-pressed={active} onClick={() => { setActive((value) => !value) }}>
        {active ? 'Filtro activo' : 'Filtrar'}
      </Button>
    )
  }
}
