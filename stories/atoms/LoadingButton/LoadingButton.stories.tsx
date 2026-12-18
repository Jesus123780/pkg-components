import React, { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { getGlobalStyle } from '../../../helpers'
import { Button } from '../Button'
import { LoadingButton } from './index'

const DESCRIPTION = `
Spinner circular de carga (SVG animado). A pesar del nombre, **no es un botón**: es el indicador que se coloca *dentro* de un botón o junto a un texto mientras una acción asíncrona está en curso.

## Cuándo usarlo
- Dentro de botones propios o de terceros (\`RippleButton\`, botones de inicio de sesión) que no tienen estado de carga: se sustituye el contenido por el spinner.
- En línea con un texto breve («Cargando opciones…») en listas, selectores o paneles.
- Si usas \`Button\` del design system, prefiere su prop \`loading\`: ya centra el spinner y conserva el ancho.

## Color
- Pasa siempre un token: \`getGlobalStyle('--color-primary-red')\` sobre fondo claro, \`getGlobalStyle('--color-icons-white')\` sobre botón primario.
- \`color='currentColor'\` hereda el color del texto del contenedor: útil cuando el botón cambia de tema.
- El valor por defecto (\`#1a73e8\`) no pertenece a la paleta; no lo dejes por omisión.

## Tamaño
- \`size\` en px (por defecto 24). Usa 16–20 junto a texto de 14 px y 24 en botones de 40–48 px de alto.

## Patrón en botones
- Mantén el botón con el mismo ancho mientras carga (ancho fijo o \`width: 100%\`) para que no salte.
- Deshabilita el botón y marca \`aria-busy\` mientras dure la acción; así no hay dobles envíos.

## Accesibilidad
- Renderiza \`role="status"\` con \`aria-label="Loading"\`: los lectores de pantalla anuncian la carga.
- Sigue girando con \`prefers-reduced-motion\`; úsalo solo durante esperas reales y breves.
`

const meta: Meta<typeof LoadingButton> = {
  title: 'atoms/LoadingButton',
  component: LoadingButton,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } }
  },
  argTypes: {
    color: { control: 'color', description: 'Color del trazo. Usa un token o `currentColor`.', table: { defaultValue: { summary: '#1a73e8' } } },
    size: { control: { type: 'range', min: 12, max: 64, step: 2 }, description: 'Lado del spinner en px.', table: { defaultValue: { summary: '24' } } }
  }
}

export default meta
type Story = StoryObj<typeof LoadingButton>

const row: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 20 }

/** Spinner con el color de marca sobre fondo claro. */
export const Default: Story = {
  args: {
    color: getGlobalStyle('--color-primary-red'),
    size: 24
  }
}

export const Sizes: Story = {
  render: () => (
    <div style={row}>
      {[16, 20, 24, 32, 48].map((size) => (
        <LoadingButton key={size} size={size} color={getGlobalStyle('--color-primary-red')} />
      ))}
    </div>
  )
}

/** Colores recomendados según el fondo. */
export const Colors: Story = {
  render: () => (
    <div style={row}>
      <LoadingButton color={getGlobalStyle('--color-primary-red')} />
      <LoadingButton color={getGlobalStyle('--color-text-black')} />
      <span style={{ display: 'inline-flex', padding: 10, borderRadius: 8, background: getGlobalStyle('--color-primary-red') }}>
        <LoadingButton color={getGlobalStyle('--color-icons-white')} />
      </span>
    </div>
  )
}

/** `currentColor`: el spinner toma el color del texto del contenedor. */
export const InheritColor: Story = {
  render: () => (
    <div style={{ ...row, color: getGlobalStyle('--color-feedback-success-dark') }}>
      <LoadingButton color='currentColor' />
      <span style={{ fontSize: 14 }}>Sincronizando…</span>
    </div>
  )
}

/** En línea con un texto breve (listas, selectores, paneles). */
export const InlineWithText: Story = {
  render: () => (
    <div role='status' style={{ ...row, gap: 8, fontSize: 14, color: getGlobalStyle('--color-neutral-gray-dark') }}>
      <LoadingButton size={18} color='currentColor' />
      Cargando opciones…
    </div>
  )
}

/**
 * Patrón de botón propio: el contenido se sustituye por el spinner, el ancho se mantiene
 * y el botón queda deshabilitado con `aria-busy` mientras dura la acción.
 */
export const InsideCustomButton: Story = {
  render: function Render () {
    const [loading, setLoading] = useState(false)
    return (
      <button
        type='button'
        disabled={loading}
        aria-busy={loading}
        onClick={() => {
          setLoading(true)
          setTimeout(() => { setLoading(false) }, 1500)
        }}
        style={{
          width: 240,
          height: 44,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: `1px solid ${getGlobalStyle('--color-neutral-gray')}`,
          borderRadius: 8,
          background: getGlobalStyle('--color-base-white'),
          cursor: loading ? 'progress' : 'pointer',
          fontSize: 14
        }}
      >
        {loading
          ? <LoadingButton color={getGlobalStyle('--color-primary-red')} />
          : 'Continuar con Google'}
      </button>
    )
  }
}

/** Sobre un botón primario: spinner blanco. */
export const InsidePrimaryButton: Story = {
  render: function Render () {
    const [loading, setLoading] = useState(false)
    return (
      <button
        type='submit'
        disabled={loading}
        aria-busy={loading}
        onClick={() => {
          setLoading(true)
          setTimeout(() => { setLoading(false) }, 1500)
        }}
        style={{
          width: 240,
          height: 44,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: 0,
          borderRadius: 8,
          background: getGlobalStyle('--color-primary-red'),
          color: getGlobalStyle('--color-icons-white'),
          cursor: loading ? 'progress' : 'pointer',
          fontSize: 14,
          fontWeight: 600
        }}
      >
        {loading
          ? <LoadingButton color={getGlobalStyle('--color-icons-white')} />
          : 'Crear mi tienda'}
      </button>
    )
  }
}

/** Con `Button` del design system usa su prop `loading` en lugar de este componente. */
export const PreferButtonLoading: Story = {
  render: function Render () {
    const [loading, setLoading] = useState(false)
    return (
      <Button
        type='button'
        primary
        loading={loading}
        disabled={loading}
        onClick={() => {
          setLoading(true)
          setTimeout(() => { setLoading(false) }, 1500)
        }}
      >
        Guardar cambios
      </Button>
    )
  }
}
