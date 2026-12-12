import type { Meta, StoryObj } from '@storybook/react'

import {
  CopyToClipboard,
  type CopyToClipboardProps
} from './index'

const meta: Meta<CopyToClipboardProps> = {
  title: 'atoms/CopyToClipboard',
  component: CopyToClipboard,
  tags: ['autodocs'],

  parameters: {
    layout: 'centered'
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
