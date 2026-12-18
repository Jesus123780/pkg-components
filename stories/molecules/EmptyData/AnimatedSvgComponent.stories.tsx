import React from 'react'
import { EmptyData } from './index'

export default {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Explica por qué una sección está vacía. Usa `variant` para elegir la ilustración y `title` y `description` para orientar al usuario.\n\n' +
          'Si hay una acción útil, activa `showAction`, escribe el verbo en `actionLabel` y conecta `onClick`. Compara las variantes **Empty**, **Lost** y **Surprised**.'
      }
    }
  },
  title: 'molecules/EmptyData',
  component: EmptyData
}

export const Default = () => {
  return (
  <EmptyData />
  )
}

export const Surprised = () => {
  return (
  <EmptyData
    variant='surprised'
    title='Sin resultados'
    description='Ningún registro coincide con los filtros actuales.'
    showAction
    actionLabel='Limpiar filtros'
  />
  )
}

export const Empty = () => {
  return (
  <EmptyData
    variant='empty'
    title='Aún no tienes productos'
    description='Crea tu primer producto para verlo aquí.'
    showAction
    actionLabel='Crear producto'
  />
  )
}

export const Lost = () => {
  return (
  <EmptyData
    variant='lost'
    title='Página no encontrada'
    description='Puede que el enlace esté desactualizado o mal escrito.'
    showAction
    actionLabel='Ir al inicio'
  />
  )
}
