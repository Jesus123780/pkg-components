import type { Meta, StoryObj } from '@storybook/react'
import React, { useState } from 'react'

import { SegmentedControl } from './index'

const meta: Meta<typeof SegmentedControl> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Elige un valor entre opciones relacionadas. Cada opción necesita un valor estable y una etiqueta.\n\n' +
          'Compara la barra segmentada y las fichas. Actualiza `value` desde `onChange` y proporciona `ariaLabel` o `ariaLabelledBy` para identificar el grupo.'
      }
    }
  },
  title: 'molecules/SegmentedControl',
  component: SegmentedControl
}
export default meta

type Story = StoryObj<typeof SegmentedControl>

const Demo = ({ variant }: { variant: 'segmented' | 'chips' }): React.ReactElement => {
  const [value, setValue] = useState<string | null>('JURIDICA')
  return (
    <SegmentedControl
      ariaLabel='Tipo de persona'
      onChange={setValue}
      options={[
        { value: 'JURIDICA', label: 'Jurídica', icon: 'IconStore' },
        { value: 'NATURAL', label: 'Natural', icon: 'IconUser' }
      ]}
      value={value}
      variant={variant}
    />
  )
}

export const Segmented: Story = { render: () => <Demo variant='segmented' /> }
export const Chips: Story = { render: () => <Demo variant='chips' /> }
