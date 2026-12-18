import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { GoogleLogin } from './index'

const DESCRIPTION = `
Botón de inicio de sesión con Google basado en \`useGoogleLogin\` (carga el script de Google y abre el popup con \`signIn\`).

> **Legacy.** El front ya no lo usa: el inicio de sesión con Google pasa por el servicio central de autenticación (\`handleCentralGoogleLogin\` en \`Login\`). Se conserva por compatibilidad.

## Comportamiento
- Queda deshabilitado hasta que el script carga (\`loaded\`) o si \`disabled\`. En Storybook, sin \`clientId\` válido, el popup no inicia sesión.
- Callbacks: \`onSuccess\`, \`onFailure\`, \`onPopupClosed\`, \`onAutoLoadFinished\`, \`onScriptLoadFailure\`. \`autoLoad\` intenta iniciar sesión al montar.
- \`popupTimeoutMs\` limita la espera del popup.

## Apariencia
- \`theme\`: \`light\` (blanco) o \`dark\` (azul). \`icon\` muestra el logo de Google. \`buttonText\` o \`children\` definen el texto.
- \`tag\` cambia el elemento (por defecto \`button\`); \`type\`, \`className\` y \`disabledStyle\` ajustan el botón.
- \`render\`: reemplaza el botón por uno propio; recibe \`{ onClick, disabled }\`.
`

const meta: Meta<typeof GoogleLogin> = {
  title: 'atoms/GoogleLogin',
  component: GoogleLogin,
  tags: ['autodocs'],
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
  args: { buttonText: 'Continuar con Google', theme: 'light', icon: true, disabled: false, clientId: '' },
  argTypes: {
    theme: { control: 'inline-radio', options: ['light', 'dark'], table: { defaultValue: { summary: 'light' } } },
    icon: { control: 'boolean', table: { defaultValue: { summary: 'true' } } },
    disabled: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    buttonText: { control: 'text', table: { defaultValue: { summary: 'Sign in with Google' } } },
    clientId: { control: 'text', description: 'Client ID de OAuth de Google.' },
    autoLoad: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    tag: { control: 'text', table: { defaultValue: { summary: 'button' } } },
    disabledStyle: { control: 'object' },
    render: { control: false },
    children: { control: false },
    onSuccess: { action: 'onSuccess' },
    onFailure: { action: 'onFailure' },
    onPopupClosed: { action: 'onPopupClosed' },
    onAutoLoadFinished: { action: 'onAutoLoadFinished' },
    onScriptLoadFailure: { action: 'onScriptLoadFailure' }
  }
}

export default meta
type Story = StoryObj<typeof GoogleLogin>

export const Light: Story = {}

export const Dark: Story = { args: { theme: 'dark' } }

export const WithoutIcon: Story = { args: { icon: false } }

export const Disabled: Story = { args: { disabled: true, disabledStyle: { opacity: 0.5 } } }

/** `render`: botón propio con el mismo comportamiento. */
export const CustomRender: Story = {
  args: {
    render: ({ onClick, disabled }) => (
      <button type='button' onClick={onClick} disabled={disabled} style={{ padding: '10px 16px', borderRadius: 8, border: '1px solid #ddd', background: '#fff', cursor: disabled ? 'not-allowed' : 'pointer' }}>
        {disabled ? 'Cargando Google…' : 'Entrar con Google'}
      </button>
    )
  }
}
