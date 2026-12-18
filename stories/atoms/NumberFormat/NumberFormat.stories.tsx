import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { NumberFormat } from './index'

const DESCRIPTION = `
Muestra un importe monetario **exacto** a partir del decimal que envía la API (texto) o de un \`bigint\` en unidades menores (centavos). No usa \`number\`, así que no pierde precisión.

- Formato según el locale y la moneda configurados con \`setNumberLocale\` (\`utils/numberLocale\`). \`currency\` fuerza otra moneda ISO.
- \`hideZeroCents\` (por defecto \`true\`): oculta \`,00\`.
- \`sign\`: \`additional\` antepone «+» (propinas, domicilio) y \`deduction\` «−» (descuentos). No se añade si el valor ya es negativo o está vacío.
- \`null\`, \`undefined\` o un texto no numérico muestran «—».
- Para cifras no monetarias usa \`numberFormat\` de \`helpers\`.
`

const meta: Meta<typeof NumberFormat> = {
  title: 'atoms/NumberFormat',
  component: NumberFormat,
  tags: ['autodocs'],
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
  args: { value: '18500.00', hideZeroCents: true },
  argTypes: {
    value: { control: 'text', description: 'Decimal exacto como texto, o `bigint` en unidades menores.' },
    currency: { control: 'text', description: 'Código ISO (COP, USD…). Por defecto, el configurado.' },
    hideZeroCents: { control: 'boolean', table: { defaultValue: { summary: 'true' } } },
    sign: { control: 'inline-radio', options: [undefined, 'additional', 'deduction'] }
  }
}

export default meta
type Story = StoryObj<typeof NumberFormat>

export const Default: Story = {}

export const WithCents: Story = { args: { value: '18500.50' } }

/** `hideZeroCents={false}` muestra siempre los decimales. */
export const ShowZeroCents: Story = { args: { hideZeroCents: false } }

/** `bigint` en unidades menores: 1.850.050 centavos. */
export const FromBigint: Story = { args: { value: BigInt(1850050) } }

export const LargeAmount: Story = { args: { value: '1234567890.99' } }

/** Valor negativo de la API. */
export const Negative: Story = { args: { value: '-4200.00' } }

/** Sin valor o inválido: «—». */
export const Empty: Story = { args: { value: null } }

export const OtherCurrency: Story = { args: { value: '49.90', currency: 'USD' } }

/** Desglose de un comprobante con `sign`. */
export const ReceiptBreakdown: Story = {
  render: () => (
    <dl style={{ display: 'grid', gridTemplateColumns: 'auto auto', gap: '6px 24px', fontSize: 14, margin: 0 }}>
      <dt>Subtotal</dt><dd style={{ margin: 0, textAlign: 'right' }}><NumberFormat value='42000.00' /></dd>
      <dt>Descuento</dt><dd style={{ margin: 0, textAlign: 'right' }}><NumberFormat value='4200.00' sign='deduction' /></dd>
      <dt>Domicilio</dt><dd style={{ margin: 0, textAlign: 'right' }}><NumberFormat value='5000.00' sign='additional' /></dd>
      <dt>Propina</dt><dd style={{ margin: 0, textAlign: 'right' }}><NumberFormat value='3780.50' sign='additional' /></dd>
      <dt><strong>Total</strong></dt><dd style={{ margin: 0, textAlign: 'right' }}><strong><NumberFormat value='46580.50' /></strong></dd>
    </dl>
  )
}
