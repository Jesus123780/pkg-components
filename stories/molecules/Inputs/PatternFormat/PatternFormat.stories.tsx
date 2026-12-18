import React from 'react'
import {
  PatternFormat,
  NumericFormat
} from './index'

export default {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Aplica un patrón visual a una cadena o un formato numérico a un importe.\n\n' +
          'Compara los ejemplos de máscara, prefijo, sufijo y separador de miles. Para identificadores que incluyen ceros iniciales, prueba también el inicio del campo.'
      }
    }
  },
  title: 'molecules/PatternFormat',
  component: PatternFormat,
  argTypes: {
    format: {
      control: {
        type: 'text'
      }
    },
    patternChar: {
      control: {
        type: 'text'
      }
    },
    value: {
      control: {
        type: 'text'
      }
    },
    allowLeadingZeros: {
      control: {
        type: 'boolean'
      }
    },
    thousandSeparator: {
      control: {
        type: 'text'
      }
    },
    prefix: {
      control: {
        type: 'text'
      }
    },
    suffix: {
      control: {
        type: 'text'
      }
    }
  }
}

const Template: React.FC = () => {
  return <PatternFormat format='%%%' patternChar='%' value={23456} />
}

export const TemplatePatternFormat = Template.bind({})

const TemplateNumeric: React.FC = () => {
  return <NumericFormat value="20020220" allowLeadingZeros thousandSeparator="," prefix={'$'} />
}

export const TemplateNumericFormat = TemplateNumeric.bind({})

// suffix

const TemplateNumericSuffix: React.FC = () => {
  return <NumericFormat value="20020220" allowLeadingZeros thousandSeparator="," suffix={'%'} />
}

export const TemplateNumericFormatSuffix = TemplateNumericSuffix.bind({})

export const TemplateCustomNumberFormat = () => (
  <NumericFormat value='20020220' prefix='$ ' thousandSeparator='.' decimalSeparator=',' />
)

// mask
const TemplateMask: React.FC = () => {
  return <PatternFormat format="+57 (###) #### ###" allowEmptyFormatting mask="_" />
}

export const TemplateMaskFormat = TemplateMask.bind({})

const TemplateCreditCard: React.FC = () => {
  return <PatternFormat value="" valueIsNumericString format="#### #### #### ####" mask="_" />
}

export const TemplateCreditCardFormat = TemplateCreditCard.bind({})
