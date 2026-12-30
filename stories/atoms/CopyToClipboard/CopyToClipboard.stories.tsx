import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'

import {
  CopyToClipboard,
  type CopyToClipboardProps
} from './index'

const DESCRIPTION = `
Botón para copiar un valor al portapapeles (códigos de venta, enlaces, identificadores técnicos).

- Usa la API \`navigator.clipboard\` y, si no está disponible (HTTP en LAN, navegadores antiguos), recurre a un \`textarea\` oculto con \`execCommand('copy')\`.
- Tras copiar muestra \`copiedMessage\` durante 2 s y lo anuncia en una región \`aria-live\`; si falla, muestra \`errorMessage\` y llama a \`onCopyError\`. Con \`text\` vacío el copiado falla.
- \`label\` es el texto del botón y su nombre accesible: con \`showText={false}\` (solo ícono) dale un nombre descriptivo, p. ej. «Copiar código de venta T-123».
- \`showText\` muestra el valor junto al botón (se corta con «…»; el valor completo queda en el tooltip).
- \`compact\` reduce el tamaño para tablas, tarjetas y cabeceras.
- \`onCopySuccess\` / \`onCopyError\`: para registrar analítica o mostrar un toast propio.
`

const meta: Meta<CopyToClipboardProps> = {
  title: 'atoms/CopyToClipboard',
  component: CopyToClipboard,
  tags: ['autodocs'],

  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } }
  },

  args: {
    text: 'https://example.com',
    label: 'Copiar',
    copiedMessage: '¡Copiado!',
    errorMessage: 'No se pudo copiar',
    showText: true,
    compact: false
  },

  argTypes: {
    text: {
      control: 'text',
      description: 'Texto que se copiará al portapapeles.'
    },

    label: {
      control: 'text',
      description: 'Etiqueta inicial del botón.'
    },

    copiedMessage: {
      control: 'text',
      description: 'Mensaje de confirmación.'
    },

    errorMessage: {
      control: 'text',
      description: 'Mensaje de error.'
    },

    showText: {
      control: 'boolean',
      description: 'Muestra el valor que se va a copiar.'
    },

    compact: {
      control: 'boolean',
      description: 'Reduce el tamaño para tablas y listas.'
    },

    onCopySuccess: {
      action: 'copySuccess'
    },

    onCopyError: {
      action: 'copyError'
    }
  }
}

export default meta

type Story = StoryObj<CopyToClipboardProps>

/* ========================================
   DEFAULT
======================================== */

export const Default: Story = {}

/* ========================================
   CUSTOM MESSAGE
======================================== */

export const CustomCopiedMessage: Story = {
  args: {
    copiedMessage: '¡Listo!'
  }
}

/* ========================================
   COMPACT
======================================== */

export const Compact: Story = {
  args: {
    compact: true,
    text: 'T-12755564'
  }
}

/* ========================================
   COMPACT ICON ONLY
======================================== */

export const CompactIconOnly: Story = {
  args: {
    compact: true,
    showText: false,
    text: 'T-12755564'
  }
}

/* ========================================
   ICON ONLY
======================================== */

export const IconOnly: Story = {
  args: {
    showText: false,
    text: 'https://example.com'
  }
}

/* ========================================
   LONG TEXT
======================================== */

export const LongText: Story = {
  args: {
    text: 'https://example.com/orders/transaction/12345678901234567890'
  },

  decorators: [
    (Story) => (
      <div style={{ width: 320 }}>
        <Story />
      </div>
    )
  ]
}

/* ========================================
   COMPACT LONG TEXT
======================================== */

export const CompactLongText: Story = {
  args: {
    compact: true,
    text: 'transaction-123456789012345678901234567890'
  },

  decorators: [
    (Story) => (
      <div style={{ width: 180 }}>
        <Story />
      </div>
    )
  ]
}

/* ========================================
   ERROR STATE
======================================== */

export const EmptyText: Story = {
  args: {
    text: '',
    showText: false
  }
}

export const CompactError: Story = {
  args: {
    text: '',
    compact: true,
    showText: false
  }
}

/* ========================================
   IN CONTEXT
======================================== */

/** Patrón de la tarjeta de pedidos: código visible y botón compacto solo ícono con nombre descriptivo. */
export const OrderReference: Story = {
  render: (args) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
      #T-96491141
      <CopyToClipboard {...args} text='T-96491141' compact showText={false} label='Copiar código de venta T-96491141' copiedMessage='Código copiado' />
    </div>
  )
}

/** Identificador técnico atenuado con copiar (sesiones de caja, transacciones). */
export const TechnicalId: Story = {
  render: (args) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4, width: 220, fontSize: 12, color: '#666' }}>
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>ID f6e75693-b659-4242-a2a3-9140a9eef5ee</span>
      <CopyToClipboard {...args} text='f6e75693-b659-4242-a2a3-9140a9eef5ee' compact showText={false} label='Copiar identificador de la sesión' copiedMessage='Identificador copiado' />
    </div>
  )
}

/** Compacto con texto corto: distingue qué copia cada botón cuando hay varios juntos. */
export const Captioned: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 4 }}>
      <CopyToClipboard {...args} text='Hamburguesa' compact showText={false} caption='Nombre' label='Copiar nombre: Hamburguesa' copiedMessage='Nombre copiado' />
      <CopyToClipboard {...args} text='ef3cacf2' compact showText={false} caption='ID' label='Copiar ID de Hamburguesa' copiedMessage='ID copiado' />
    </div>
  )
}
