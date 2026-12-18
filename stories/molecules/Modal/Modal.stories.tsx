import React from 'react'
import { type StoryFn, type Meta } from '@storybook/react'
import { AwesomeModal, type AwesomeModalProps } from './index'

export default {
  tags: ['autodocs'],
  parameters: {
    docs: {
      story: { inline: false, height: 440 },
      description: {
        component: 'Contenedor superpuesto para acciones que requieren atención. Controla la visibilidad con `show` y coloca el contenido en `children`.\n\n' +
          'Compara los tamaños pequeño, mediano y grande con el ejemplo de cámara. Abre cada variante en su propia historia para probar el cierre y el espacio disponible.'
      }
    }
  },
  title: 'molecules/Modal',
  component: AwesomeModal
} as Meta

const Template: StoryFn<AwesomeModalProps> = (args) => <AwesomeModal {...args} />

export const Primary = Template.bind({})
Primary.args = {
  children: 'Initial AwesomeModal',
  show: true // Make sure to include the 'show' prop here
}

export const ModalMedium = Template.bind({})
ModalMedium.args = {
  children: 'Medium AwesomeModal',
  size: 'medium',
  show: true
}

export const ModalLarge = Template.bind({})
ModalLarge.args = {
  children: 'Large AwesomeModal',
  size: 'large',
  show: true
}

export const ModalSmall = Template.bind({})
ModalSmall.args = {
  children: 'Small AwesomeModal',
  size: 'small',
  show: true
}

export const ModalCamera = Template.bind({})
ModalCamera.args = {
  children: '',
  show: true,
  padding: '0',
  title: 'Acerca tu cédula de identidad a la pantalla para ser escaneada',
  iconSize: 48,
  header: true,
  height: '642px',
  customHeight: 'calc(642px - 200px)',
  footer: true,
  size: '961px',
  headerColor: 'var(--color-primary-green2)',
  iconColor: 'var(--color-icons-white)',
  justifyButtons: 'end'
}
