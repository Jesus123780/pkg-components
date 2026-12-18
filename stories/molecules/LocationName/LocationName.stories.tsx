import type { Meta, StoryObj } from '@storybook/react'
import { fn } from '@storybook/test'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { LocationName } from './index'

const router = {
  back: fn(), forward: fn(), refresh: fn(), push: fn(), replace: fn(), prefetch: fn()
}

const meta: Meta<typeof LocationName> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Encabezado de búsqueda para escritorio. Coloca la consulta en `children` para mostrarla debajo de «Buscado por». El encabezado se oculta cuando la ventana mide 960 px o menos.\n\nEl componente requiere el contexto de navegación de Next.js. Esta historia proporciona un enrutador de prueba.'
      }
    }
  },
  component: LocationName,
  title: 'molecules/LocationName',
  decorators: [
    Story => <AppRouterContext.Provider value={router}><Story /></AppRouterContext.Provider>
  ],
  argTypes: {
    Text: { control: false, description: 'Propiedad heredada. La vista actual solo muestra el contenido de children.' },
    children: { control: 'text', description: 'Consulta o ubicación que se está buscando.' }
  }
}

export default meta
export const LocationNameTemplate: StoryObj<typeof LocationName> = {
  args: { children: 'Cafeterías en Chapinero' }
}
