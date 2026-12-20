import type { Meta, StoryObj } from '@storybook/react'
import React, { useState } from 'react'

import { InputHooks } from './InputHooks'

const meta: Meta<typeof InputHooks> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Campo para formularios que gestionan el valor y la validación desde el padre. Identifica el dato con `name` y explica su propósito en `title`.\n\n' +
          'Compara el estado normal, la ayuda y el error. Actualiza `value` cuando cambie el contenido y retira el mensaje al corregir el valor.'
      }
    }
  },
  component: InputHooks,
  title: 'molecules/InputHooks',
  args: {
  }
}

export default meta

type Story = StoryObj<typeof InputHooks>

export const InputHooksPrimary: Story = {
  args: {
    autoComplete: 'off',
    value: 'Café de la casa',
    title: 'Nombre del producto',
    error: false
  }
}

export const InputHooksError: Story = {
  args: {
    autoComplete: 'off',
    value: 'Café de la casa',
    title: 'Nombre del producto',
    error: true
  }
}

export const InputHooksInfo: Story = {
  args: {
    autoComplete: 'off',
    value: 'Café de la casa',
    title: 'Nombre del producto',
    error: false,
    info: 'Este nombre aparece en el catálogo.'
  }
}

/** Densidad compacta (44 px, sin márgenes externos) para formularios administrativos con muchos campos. */
export const InputHooksCompact: Story = {
  args: {
    autoComplete: 'off',
    value: '',
    title: 'Nombre del producto',
    density: 'compact'
  }
}

const FloatingField = (props: React.ComponentProps<typeof InputHooks>) => {
  const [value, setValue] = useState(String(props.value ?? ''))
  return <InputHooks {...props} value={value} onChange={(event) => { setValue(event.target.value) }} />
}

/**
 * Etiqueta flotante: en reposo dentro del campo; sube con foco o con valor (0 incluido) y vuelve al
 * vaciarlo y salir. El placeholder solo aparece con la etiqueta arriba. Prueba con Tab entre campos.
 */
export const FloatingLabelStates: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 16, maxWidth: 360 }}>
      <FloatingField id='fl-empty' name='empty' title='Nombre del producto' />
      <FloatingField id='fl-value' name='value' title='Con valor' value='Café de la casa' />
      <FloatingField id='fl-zero' name='zero' title='Cantidad' type='number' value='0' />
      <FloatingField id='fl-placeholder' name='placeholder' placeholder='Ej. HAM-000123' title='SKU' />
      <FloatingField errorMessage='El nombre debe tener al menos 2 caracteres.' id='fl-error' name='error' title='Con error' value='P' />
      <FloatingField disabled id='fl-disabled' name='disabled' title='Deshabilitado' />
      <FloatingField id='fl-readonly' name='readonly' readOnly title='Solo lectura' value='No editable' />
      <FloatingField as='textarea' id='fl-textarea' name='textarea' range={{ min: 0, max: 180 }} title='Descripción' />
      <FloatingField density='compact' id='fl-compact' name='compact' title='Compacto' />
      <FloatingField as='textarea' density='compact' id='fl-compact-textarea' name='compactTextarea' title='Descripción compacta' />
    </div>
  )
}
