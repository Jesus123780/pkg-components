import type { Meta, StoryObj } from '@storybook/react'
import { fn } from '@storybook/test'
import { PhoneInput } from './index'

const meta: Meta<typeof PhoneInput> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Combina el selector de país y el número local. Configura `defaultCountry` y, si hace falta, limita las opciones con `countryOptions`.\n\n' +
          'Al cambiar el país, revisa la representación internacional y el estado de validez recibidos en `onChangeDetails`. Conserva el teléfono como texto para mantener el prefijo.'
      }
    }
  },
  title: 'molecules/PhoneInput',
  component: PhoneInput
}

export default meta
export const TemplatePhoneInput: StoryObj<typeof PhoneInput> = {
  args: { defaultCountry: 'CO', required: true, onChange: fn(), onChangeDetails: fn() }
}
